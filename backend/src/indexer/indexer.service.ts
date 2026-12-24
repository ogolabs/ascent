import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";
import { parseAbiItem, type Address } from "viem";
import { AuthService } from "../auth/auth.service";
import { ElectroneumService } from "../blockchain/electroneum.service";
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

const DEFAULT_LOOKBACK_BLOCKS = 200n;

@Injectable()
export class IndexerService {
  constructor(
    private readonly configService: ConfigService,
    private readonly electroneumService: ElectroneumService,
    private readonly authService: AuthService,
    @InjectModel(IndexedTransaction.name)
    private readonly txModel: Model<IndexedTransactionDocument>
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

  async getUserTransactions(playerId: string, limit = 25, offset = 0) {
    const profile = await this.authService.getProfile(playerId);
    const wallet = profile.walletAddress.toLowerCase();
    const safeLimit = Math.min(Math.max(1, limit), 100);
    const safeOffset = Math.max(0, offset);

    const items = await this.txModel
      .find({ $or: [{ from: wallet }, { to: wallet }] })
      .sort({ blockNumber: -1, logIndex: -1 })
      .skip(safeOffset)
      .limit(safeLimit)
      .lean<IndexedTransaction[]>()
      .exec();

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
        });
        indexedCount += 1;
      }
    }

    return {
      chainId,
      fromBlock: Number(fromBlock),
      toBlock: Number(latestBlock),
      indexedCount,
    };
  }
}
