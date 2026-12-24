import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Optional,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";
import { formatUnits, type Address, type Hex } from "viem";
import { User, type UserDocument } from "../auth/schemas/user.schema";
import { ElectroneumService } from "../blockchain/electroneum.service";
import { CacheService } from "../cache/cache.service";
import { calculateServiceFee } from "./fee-calculator";
import { FeeConfig, type FeeConfigDocument } from "./schemas/fee-config.schema";
import {
  GasSponsorship,
  type GasSponsorshipDocument,
} from "./schemas/gas-sponsorship.schema";
import {
  RelayerWallet,
  type RelayerWalletDocument,
} from "./schemas/relayer-wallet.schema";

export const DEFAULT_FEE_CONFIG = {
  key: "default",
  feeBps: 1000, // 10%
  maxFeeAmount: "1500000", // $1.50 for 6-decimal stablecoins
  decimals: 6,
  enabled: true,
};

const TWO_ERC20_TRANSFERS_GAS_LIMIT = 140_000n;
const GAS_BUFFER_PERCENT = 115n;
const LEASE_MS = 30_000;
const FEE_CONFIG_CACHE_KEY = "ascent:fee-config:v1";
const FEE_CONFIG_CACHE_TTL_SECONDS = 60;

@Injectable()
export class RelayerService {
  constructor(
    private readonly configService: ConfigService,
    private readonly electroneumService: ElectroneumService,
    private readonly cacheService: CacheService,
    @InjectModel(FeeConfig.name)
    private readonly feeConfigModel: Model<FeeConfigDocument>,
    @InjectModel(GasSponsorship.name)
    private readonly sponsorshipModel: Model<GasSponsorshipDocument>,
    @InjectModel(RelayerWallet.name)
    private readonly relayerWalletModel: Model<RelayerWalletDocument>,
    @Optional()
    @InjectModel(User.name)
    private readonly userModel?: Model<UserDocument>
  ) {}

  async getFeeConfig() {
    const cached = await this.cacheService.getJson<{
      feeBps: number;
      maxFeeAmount: string;
      decimals: number;
      enabled: boolean;
      gasVaultAddress: string | null;
      treasuryAddress: string | null;
    }>(FEE_CONFIG_CACHE_KEY);
    if (cached) {
      return cached;
    }

    const doc = await this.feeConfigModel
      .findOne({ key: "default" })
      .lean<FeeConfig>()
      .exec()
      .catch(() => null);

    const active = doc ?? DEFAULT_FEE_CONFIG;
    const result = {
      feeBps: active.feeBps,
      maxFeeAmount: active.maxFeeAmount,
      decimals: active.decimals,
      enabled: active.enabled,
      gasVaultAddress:
        this.configService.get<string>("GAS_VAULT_ADDRESS")?.trim() || null,
      treasuryAddress:
        this.configService.get<string>("TREASURY_ADDRESS")?.trim() || null,
    };

    await this.cacheService.setJson(
      FEE_CONFIG_CACHE_KEY,
      result,
      FEE_CONFIG_CACHE_TTL_SECONDS
    );
    return result;
  }

  async sponsorGas(params: {
    playerId: string;
    intentId: string;
    userWallet: string;
    tokenAddress: string;
    amountBaseUnits: string;
    feeInclusive: boolean;
  }) {
    const rateLimit = await this.cacheService.checkRateLimit(
      `rl:sponsor:${params.playerId}`,
      20,
      60
    );
    if (!rateLimit.allowed) {
      throw new HttpException(
        "Rate limit exceeded. Please wait before trying again.",
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    const vaultAddress = this.configService
      .get<string>("GAS_VAULT_ADDRESS")
      ?.trim();
    if (!vaultAddress || !/^0x[a-fA-F0-9]{40}$/.test(vaultAddress)) {
      throw new ServiceUnavailableException(
        "GAS_VAULT_ADDRESS is not configured."
      );
    }

    const feeConfig = await this.getFeeConfig();
    if (!feeConfig.enabled) {
      throw new ServiceUnavailableException(
        "Gas sponsorship is temporarily paused."
      );
    }

    const feeMath = calculateServiceFee({
      amountBaseUnits: BigInt(params.amountBaseUnits),
      feeBps: feeConfig.feeBps,
      maxFeeAmount: BigInt(feeConfig.maxFeeAmount),
      feeInclusive: params.feeInclusive,
    });

    if (this.userModel) {
      const userDoc = await this.userModel
        .findOne({ openfortPlayerId: params.playerId })
        .select("spendingLimits")
        .lean<User>()
        .exec()
        .catch(() => null);
      const perTxLimit = userDoc?.spendingLimits?.perTxUsd;
      if (typeof perTxLimit === "number" && perTxLimit > 0) {
        const debitUsd = Number(
          formatUnits(feeMath.totalUserDebit, feeConfig.decimals)
        );
        if (debitUsd > perTxLimit) {
          throw new BadRequestException(
            `This transfer exceeds your per-transfer spending limit of $${perTxLimit.toFixed(2)}. Update your limit in Settings to continue.`
          );
        }
      }
    }

    // Check on-chain stablecoin balance and current native ETN gas balance in parallel
    const [tokenBalance, gasPrice, currentEtnBalance] = await Promise.all([
      this.electroneumService.getErc20Balance(
        params.tokenAddress as Address,
        params.userWallet as Address
      ),
      this.electroneumService.estimateGasPrice(),
      this.electroneumService.getNativeBalance(params.userWallet as Address),
    ]);
    if (tokenBalance < feeMath.totalUserDebit) {
      throw new BadRequestException(
        "Insufficient stablecoin balance to cover transfer and Service Fee."
      );
    }

    const requiredGasWei =
      (TWO_ERC20_TRANSFERS_GAS_LIMIT * gasPrice * GAS_BUFFER_PERCENT) / 100n;
    const deficitWei =
      requiredGasWei > currentEtnBalance
        ? requiredGasWei - currentEtnBalance
        : 0n;
    const availableAfterTopUp =
      currentEtnBalance >= requiredGasWei ? currentEtnBalance : requiredGasWei;

    // Atomic idempotency guard: returns existing doc if intentId was already claimed
    let existingRecord: GasSponsorship | null = null;
    try {
      existingRecord = await this.sponsorshipModel
        .findOneAndUpdate(
          { intentId: params.intentId },
          {
            $setOnInsert: {
              intentId: params.intentId,
              playerId: params.playerId,
              userWallet: params.userWallet.toLowerCase(),
              tokenAddress: params.tokenAddress.toLowerCase(),
              amountBaseUnits: params.amountBaseUnits,
              serviceFeeBaseUnits: feeMath.serviceFee.toString(),
              feeInclusive: params.feeInclusive,
              gasDripWei: deficitWei.toString(),
              status: "pending",
            },
          },
          { upsert: true, new: false }
        )
        .lean<GasSponsorship>()
        .exec();
    } catch (error) {
      const code = (error as { code?: number })?.code;
      if (code === 11000) {
        const dup = await this.sponsorshipModel
          .findOne({ intentId: params.intentId })
          .lean<GasSponsorship>()
          .exec();
        return {
          duplicate: true,
          intentId: params.intentId,
          status: dup?.status ?? "pending",
          txHash: dup?.txHash ?? null,
          gasDripWei: dup?.gasDripWei ?? deficitWei.toString(),
          requiredGasWei: requiredGasWei.toString(),
          availableGasWei: availableAfterTopUp.toString(),
          serviceFeeBaseUnits:
            dup?.serviceFeeBaseUnits ?? feeMath.serviceFee.toString(),
        };
      }
      throw error;
    }

    if (existingRecord) {
      return {
        duplicate: true,
        intentId: existingRecord.intentId,
        status: existingRecord.status,
        txHash: existingRecord.txHash ?? null,
        gasDripWei: existingRecord.gasDripWei,
        requiredGasWei: requiredGasWei.toString(),
        availableGasWei: availableAfterTopUp.toString(),
        serviceFeeBaseUnits: existingRecord.serviceFeeBaseUnits,
      };
    }

    // Wallet already has enough ETN for both ERC-20 transfers: skip vault drip completely
    if (deficitWei === 0n) {
      await this.sponsorshipModel
        .updateOne(
          { intentId: params.intentId },
          { $set: { status: "sufficient", gasDripWei: "0" } }
        )
        .exec();

      return {
        duplicate: false,
        intentId: params.intentId,
        status: "sufficient" as const,
        txHash: null,
        gasDripWei: "0",
        requiredGasWei: requiredGasWei.toString(),
        availableGasWei: currentEtnBalance.toString(),
        serviceFeeBaseUnits: feeMath.serviceFee.toString(),
        recipientReceivesBaseUnits: feeMath.recipientReceives.toString(),
        totalUserDebitBaseUnits: feeMath.totalUserDebit.toString(),
      };
    }

    // Acquire atomic relayer lease if a pool exists
    const now = new Date();
    const leasedWallet = await this.relayerWalletModel
      .findOneAndUpdate(
        {
          active: true,
          $or: [{ lockedUntil: null }, { lockedUntil: { $lte: now } }],
        },
        { $set: { lockedUntil: new Date(now.getTime() + LEASE_MS) } },
        { new: true }
      )
      .lean<RelayerWallet>()
      .exec()
      .catch(() => null);

    try {
      const txHash = await this.electroneumService.callSponsorGas({
        vaultAddress: vaultAddress as Address,
        recipient: params.userWallet as Address,
        gasAmountWei: deficitWei,
        intentId: params.intentId,
      });

      await this.sponsorshipModel
        .updateOne(
          { intentId: params.intentId },
          { $set: { status: "dripped", txHash } }
        )
        .exec();

      return {
        duplicate: false,
        intentId: params.intentId,
        status: "dripped" as const,
        txHash,
        gasDripWei: deficitWei.toString(),
        requiredGasWei: requiredGasWei.toString(),
        availableGasWei: (currentEtnBalance + deficitWei).toString(),
        serviceFeeBaseUnits: feeMath.serviceFee.toString(),
        recipientReceivesBaseUnits: feeMath.recipientReceives.toString(),
        totalUserDebitBaseUnits: feeMath.totalUserDebit.toString(),
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Gas sponsorship failed";
      await this.sponsorshipModel
        .updateOne(
          { intentId: params.intentId },
          { $set: { status: "failed", errorMessage: message } }
        )
        .exec();
      throw error;
    } finally {
      if (leasedWallet?.address) {
        await this.relayerWalletModel
          .updateOne(
            { address: leasedWallet.address },
            { $set: { lockedUntil: null } }
          )
          .exec()
          .catch(() => undefined);
      }
    }
  }

  async broadcastPair(params: {
    principalSignedTx: string;
    feeSignedTx: string;
  }) {
    const principalTxHash = await this.electroneumService.sendRawTransaction(
      params.principalSignedTx as Hex
    );
    const feeTxHash = await this.electroneumService.sendRawTransaction(
      params.feeSignedTx as Hex
    );

    void this.invalidateCachesAfterBroadcast(principalTxHash).catch(
      () => undefined
    );

    return {
      principalTxHash,
      feeTxHash,
    };
  }

  private async invalidateCachesAfterBroadcast(
    principalTxHash: Hex
  ): Promise<void> {
    if (
      typeof this.electroneumService.getPublicClient !== "function" ||
      typeof this.electroneumService.getChain !== "function"
    ) {
      return;
    }

    const publicClient = this.electroneumService.getPublicClient();
    const chainId = this.electroneumService.getChain().id;

    const receipt = await publicClient.waitForTransactionReceipt({
      hash: principalTxHash,
      timeout: 30_000,
    });

    await Promise.all([
      this.cacheService.delete(`ascent:indexer:synced:${chainId}`),
      this.cacheService.delete(
        `ascent:ai:balances:${receipt.from.toLowerCase()}`
      ),
    ]);
  }
}
