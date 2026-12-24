import { Injectable, Logger, Optional } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";
import { parseAbiItem, type Address } from "viem";
import { AuthService } from "../auth/auth.service";
import { User, type UserDocument } from "../auth/schemas/user.schema";
import { ElectroneumService } from "../blockchain/electroneum.service";
import { CacheService } from "../cache/cache.service";
import {
  SavedContact,
  type SavedContactDocument,
} from "../contacts/schemas/saved-contact.schema";
import { VERIFIED_HYPERLANE_ROUTES } from "../hyperlane/hyperlane.registry";
import {
  IndexedTransaction,
  type IndexedTransactionDocument,
} from "./schemas/transaction.schema";

const TRANSFER_EVENT = parseAbiItem(
  "event Transfer(address indexed from, address indexed to, uint256 value)"
);
const GAS_SPONSORED_EVENT = parseAbiItem(
  "event GasSponsored(address indexed recipient, uint256 amount, bytes32 indexed intentId, address indexed relayer)"
);

const DEFAULT_LOOKBACK_BLOCKS = 2_000n;
const INDEXER_SYNC_TTL_SECONDS = 15;
const INDEXER_LAST_BLOCK_TTL_SECONDS = 3600;

@Injectable()
export class IndexerService {
  private readonly logger = new Logger(IndexerService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly electroneumService: ElectroneumService,
    private readonly authService: AuthService,
    private readonly cacheService: CacheService,
    @InjectModel(IndexedTransaction.name)
    private readonly txModel: Model<IndexedTransactionDocument>,
    @Optional()
    @InjectModel(User.name)
    private readonly userModel?: Model<UserDocument>,
    @Optional()
    @InjectModel(SavedContact.name)
    private readonly savedContactModel?: Model<SavedContactDocument>
  ) {}

  async recordEvent(event: {
    txHash: string;
    logIndex: number;
    blockNumber: number;
    kind: "erc20_transfer" | "gas_sponsored";
    tokenAddress: string;
    from: string;
    to: string;
    amountBaseUnits: string;
    chainId: number;
    timestamp?: Date;
  }) {
    await this.txModel
      .findOneAndUpdate(
        { txHash: event.txHash.toLowerCase(), logIndex: event.logIndex },
        {
          $setOnInsert: {
            txHash: event.txHash.toLowerCase(),
            logIndex: event.logIndex,
            blockNumber: event.blockNumber,
            kind: event.kind,
            tokenAddress: event.tokenAddress.toLowerCase(),
            from: event.from.toLowerCase(),
            to: event.to.toLowerCase(),
            amountBaseUnits: event.amountBaseUnits,
            chainId: event.chainId,
            timestamp: event.timestamp ?? new Date(),
          },
        },
        { upsert: true, new: false }
      )
      .exec();
  }

  async syncRecentIfStale(options?: { force?: boolean }): Promise<void> {
    if (
      typeof this.electroneumService?.getChain !== "function" ||
      typeof this.electroneumService?.getPublicClient !== "function"
    ) {
      return;
    }

    const chainId = this.electroneumService.getChain().id;
    const throttleKey = `ascent:indexer:synced:${chainId}`;

    if (!options?.force) {
      const recentlySynced = await this.cacheService.getJson<{ at: number }>(
        throttleKey
      );
      if (recentlySynced) {
        return;
      }
    }

    await this.cacheService.setJson(
      throttleKey,
      { at: Date.now() },
      INDEXER_SYNC_TTL_SECONDS
    );

    try {
      const lastBlockEntry = await this.cacheService.getJson<{
        blockNumber: number;
      }>(`ascent:indexer:last-block:${chainId}`);

      if (lastBlockEntry && typeof lastBlockEntry.blockNumber === "number") {
        const client = this.electroneumService.getPublicClient();
        const latest = await client.getBlockNumber();
        const lastIndexed = BigInt(lastBlockEntry.blockNumber);
        if (latest > lastIndexed) {
          const minAllowed =
            latest > DEFAULT_LOOKBACK_BLOCKS
              ? latest - DEFAULT_LOOKBACK_BLOCKS
              : 0n;
          const nextFrom =
            lastIndexed + 1n > minAllowed ? lastIndexed + 1n : minAllowed;
          await this.runTick(Number(nextFrom), Number(latest));
        }
        return;
      }

      await this.runTick();
    } catch (error) {
      this.logger.warn(
        `Indexer sync skipped due to RPC error: ${error instanceof Error ? error.message : "unknown"}`
      );
    }
  }

  async getUserTransactions(playerId: string, limit = 25, offset = 0) {
    await this.syncRecentIfStale();

    const profile = await this.authService.getProfile(playerId);
    const wallet = profile.walletAddress.toLowerCase();
    const safeLimit = Math.min(Math.max(1, limit), 100);
    const safeOffset = Math.max(0, offset);
    const treasuryLower =
      this.configService.get<string>("TREASURY_ADDRESS")?.trim().toLowerCase() ??
      "";

    const rawItems = await this.txModel
      .find({ $or: [{ from: wallet }, { to: wallet }] })
      .sort({ blockNumber: -1, logIndex: -1 })
      .skip(safeOffset)
      .limit(safeLimit)
      .lean<IndexedTransaction[]>()
      .exec();

    const labelByAddress = new Map<string, string>();
    const counterparties = Array.from(
      new Set(
        rawItems
          .filter((item) => item.kind === "erc20_transfer")
          .map((item) =>
            item.from.toLowerCase() === wallet
              ? item.to.toLowerCase()
              : item.from.toLowerCase()
          )
          .filter((addr) => addr !== wallet && addr !== treasuryLower)
      )
    );

    if (counterparties.length > 0) {
      if (this.userModel) {
        const users = await this.userModel
          .find({ walletAddress: { $in: counterparties } })
          .select("walletAddress handle name")
          .lean<User[]>()
          .exec()
          .catch(() => []);
        for (const u of users) {
          const label = u.handle ? `@${u.handle}` : u.name;
          if (label) {
            labelByAddress.set(u.walletAddress.toLowerCase(), label);
          }
        }
      }
      if (this.savedContactModel) {
        const saved = await this.savedContactModel
          .find({ playerId, walletAddress: { $in: counterparties } })
          .select("walletAddress nickname")
          .lean<SavedContact[]>()
          .exec()
          .catch(() => []);
        // Saved nicknames take highest priority
        for (const s of saved) {
          labelByAddress.set(s.walletAddress.toLowerCase(), s.nickname);
        }
      }
    }

    const items = rawItems.map((item) => {
      const isServiceFee =
        item.kind === "erc20_transfer" &&
        Boolean(treasuryLower) &&
        item.to.toLowerCase() === treasuryLower;
      const counterparty =
        item.from.toLowerCase() === wallet
          ? item.to.toLowerCase()
          : item.from.toLowerCase();
      const counterpartyLabel = isServiceFee
        ? undefined
        : labelByAddress.get(counterparty);
      return {
        ...item,
        isServiceFee,
        ...(counterpartyLabel ? { counterpartyLabel } : {}),
      };
    });

    return {
      walletAddress: wallet,
      items,
      limit: safeLimit,
      offset: safeOffset,
    };
  }

  async runTick(fromBlockOverride?: number, toBlockOverride?: number) {
    const client = this.electroneumService.getPublicClient();
    const chainId = this.electroneumService.getChain().id;
    const latestBlock =
      toBlockOverride !== undefined
        ? BigInt(toBlockOverride)
        : await client.getBlockNumber();

    const fromBlock =
      fromBlockOverride !== undefined
        ? BigInt(fromBlockOverride)
        : latestBlock > DEFAULT_LOOKBACK_BLOCKS
          ? latestBlock - DEFAULT_LOOKBACK_BLOCKS
          : 0n;

    const trackedTokens: Address[] =
      this.electroneumService.getNetwork() === "mainnet"
        ? VERIFIED_HYPERLANE_ROUTES.map((route) => route.electroneumRouter)
        : [
            this.configService.get<string>("TESTNET_USDC_ADDRESS")?.trim(),
            this.configService.get<string>("TESTNET_USDT_ADDRESS")?.trim(),
          ].filter(
            (addr): addr is Address =>
              typeof addr === "string" && /^0x[a-fA-F0-9]{40}$/.test(addr)
          );

    const blockTimestamps = new Map<bigint, Date>();
    const resolveBlockTimestamp = async (blockNumber: bigint): Promise<Date> => {
      const cached = blockTimestamps.get(blockNumber);
      if (cached) return cached;
      try {
        const block = await client.getBlock({ blockNumber });
        const date = new Date(Number(block.timestamp) * 1000);
        blockTimestamps.set(blockNumber, date);
        return date;
      } catch {
        const fallback = new Date();
        blockTimestamps.set(blockNumber, fallback);
        return fallback;
      }
    };

    let indexedCount = 0;

    for (const token of trackedTokens) {
      const logs = await client.getLogs({
        address: token,
        event: TRANSFER_EVENT,
        fromBlock,
        toBlock: latestBlock,
      });

      for (const log of logs) {
        if (
          !log.transactionHash ||
          log.logIndex === null ||
          log.blockNumber === null
        ) {
          continue;
        }
        const timestamp = await resolveBlockTimestamp(log.blockNumber);
        await this.recordEvent({
          txHash: log.transactionHash,
          logIndex: Number(log.logIndex),
          blockNumber: Number(log.blockNumber),
          kind: "erc20_transfer",
          tokenAddress: token,
          from: String(log.args.from ?? "0x0"),
          to: String(log.args.to ?? "0x0"),
          amountBaseUnits: String(log.args.value ?? 0n),
          chainId,
          timestamp,
        });
        indexedCount += 1;
      }
    }

    const vaultAddress = this.configService
      .get<string>("GAS_VAULT_ADDRESS")
      ?.trim();
    if (vaultAddress && /^0x[a-fA-F0-9]{40}$/.test(vaultAddress)) {
      const vaultLogs = await client.getLogs({
        address: vaultAddress as Address,
        event: GAS_SPONSORED_EVENT,
        fromBlock,
        toBlock: latestBlock,
      });

      for (const log of vaultLogs) {
        if (
          !log.transactionHash ||
          log.logIndex === null ||
          log.blockNumber === null
        ) {
          continue;
        }
        const timestamp = await resolveBlockTimestamp(log.blockNumber);
        await this.recordEvent({
          txHash: log.transactionHash,
          logIndex: Number(log.logIndex),
          blockNumber: Number(log.blockNumber),
          kind: "gas_sponsored",
          tokenAddress: vaultAddress,
          from: vaultAddress,
          to: String(log.args.recipient ?? "0x0"),
          amountBaseUnits: String(log.args.amount ?? 0n),
          chainId,
          timestamp,
        });
        indexedCount += 1;
      }
    }

    await this.cacheService.setJson(
      `ascent:indexer:last-block:${chainId}`,
      { blockNumber: Number(latestBlock) },
      INDEXER_LAST_BLOCK_TTL_SECONDS
    );

    return {
      chainId,
      fromBlock: Number(fromBlock),
      toBlock: Number(latestBlock),
      indexedCount,
    };
  }
}
