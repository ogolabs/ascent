import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";
import type { Address, Hex } from "viem";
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
const GAS_BUFFER_PERCENT = 120n;
const LEASE_MS = 30_000;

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
    private readonly relayerWalletModel: Model<RelayerWalletDocument>
  ) {}

  async getFeeConfig() {
    const doc = await this.feeConfigModel
      .findOne({ key: "default" })
      .lean<FeeConfig>()
      .exec()
      .catch(() => null);

    const active = doc ?? DEFAULT_FEE_CONFIG;
    return {
      feeBps: active.feeBps,
      maxFeeAmount: active.maxFeeAmount,
      decimals: active.decimals,
      enabled: active.enabled,
      gasVaultAddress:
        this.configService.get<string>("GAS_VAULT_ADDRESS")?.trim() || null,
      treasuryAddress:
        this.configService.get<string>("TREASURY_ADDRESS")?.trim() || null,
    };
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

    // Check on-chain stablecoin balance (never check user's ETN balance)
    const tokenBalance = await this.electroneumService.getErc20Balance(
      params.tokenAddress as Address,
      params.userWallet as Address
    );
    if (tokenBalance < feeMath.totalUserDebit) {
      throw new BadRequestException(
        "Insufficient stablecoin balance to cover transfer and Service Fee."
      );
    }

    const gasPrice = await this.electroneumService.estimateGasPrice();
    const gasDripWei =
      (TWO_ERC20_TRANSFERS_GAS_LIMIT * gasPrice * GAS_BUFFER_PERCENT) / 100n;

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
              gasDripWei: gasDripWei.toString(),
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
          gasDripWei: dup?.gasDripWei ?? gasDripWei.toString(),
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
        serviceFeeBaseUnits: existingRecord.serviceFeeBaseUnits,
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
        gasAmountWei: gasDripWei,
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
        gasDripWei: gasDripWei.toString(),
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

    return {
      principalTxHash,
      feeTxHash,
    };
  }
}
