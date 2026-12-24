import { BadRequestException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Model } from "mongoose";
import type { UserDocument } from "../auth/schemas/user.schema";
import type { ElectroneumService } from "../blockchain/electroneum.service";
import type { CacheService } from "../cache/cache.service";
import { calculateServiceFee } from "./fee-calculator";
import { RelayerService } from "./relayer.service";
import type { FeeConfigDocument } from "./schemas/fee-config.schema";
import type { GasSponsorshipDocument } from "./schemas/gas-sponsorship.schema";
import type { RelayerWalletDocument } from "./schemas/relayer-wallet.schema";

describe("calculateServiceFee", () => {
  it("charges 10% Fee-on-Top under the $1.50 cap", () => {
    const res = calculateServiceFee({
      amountBaseUnits: 10_000_000n, // $10.00
      feeBps: 1000,
      maxFeeAmount: 1_500_000n,
      feeInclusive: false,
    });
    expect(res.serviceFee).toBe(1_000_000n);
    expect(res.recipientReceives).toBe(10_000_000n);
    expect(res.totalUserDebit).toBe(11_000_000n);
  });

  it("caps Service Fee at $1.50 for large transfers", () => {
    const res = calculateServiceFee({
      amountBaseUnits: 100_000_000n, // $100.00
      feeBps: 1000,
      maxFeeAmount: 1_500_000n,
      feeInclusive: false,
    });
    expect(res.serviceFee).toBe(1_500_000n);
    expect(res.totalUserDebit).toBe(101_500_000n);
  });

  it("deducts fee from recipient amount in Fee-Inclusive mode", () => {
    const res = calculateServiceFee({
      amountBaseUnits: 10_000_000n,
      feeBps: 1000,
      maxFeeAmount: 1_500_000n,
      feeInclusive: true,
    });
    expect(res.serviceFee).toBe(1_000_000n);
    expect(res.recipientReceives).toBe(9_000_000n);
    expect(res.totalUserDebit).toBe(10_000_000n);
  });
});

describe("RelayerService atomic idempotency", () => {
  function buildService(
    erc20Balance: bigint,
    nativeBalance = 0n,
    spendingLimits?: { perTxUsd?: number | null; dailyUsd?: number | null }
  ) {
    const records = new Map<string, Record<string, unknown>>();
    const callSponsorGas = jest.fn().mockResolvedValue("0xdrip123");

    const feeConfigModel = {
      findOne: jest.fn().mockReturnValue({
        lean: () => ({ exec: jest.fn().mockResolvedValue(null) }),
      }),
    } as unknown as Model<FeeConfigDocument>;

    const sponsorshipModel = {
      findOneAndUpdate: jest.fn((filter: { intentId: string }, update: { $setOnInsert: Record<string, unknown> }) => ({
        lean: () => ({
          exec: async () => {
            const existing = records.get(filter.intentId) ?? null;
            if (!existing) {
              records.set(filter.intentId, { ...update.$setOnInsert });
            }
            return existing;
          },
        }),
      })),
      updateOne: jest.fn((filter: { intentId: string }, update: { $set: Record<string, unknown> }) => ({
        exec: async () => {
          const current = records.get(filter.intentId) ?? {};
          records.set(filter.intentId, { ...current, ...update.$set });
        },
      })),
      findOne: jest.fn((filter: { intentId: string }) => ({
        lean: () => ({ exec: async () => records.get(filter.intentId) ?? null }),
      })),
    } as unknown as Model<GasSponsorshipDocument>;

    const relayerWalletModel = {
      findOneAndUpdate: jest.fn().mockReturnValue({
        lean: () => ({ exec: jest.fn().mockResolvedValue(null) }),
      }),
      updateOne: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue({}),
      }),
    } as unknown as Model<RelayerWalletDocument>;

    const configService = {
      get: (key: string) =>
        key === "GAS_VAULT_ADDRESS"
          ? "0x1111111111111111111111111111111111111111"
          : undefined,
    } as unknown as ConfigService;

    const electroneumService = {
      getErc20Balance: jest.fn().mockResolvedValue(erc20Balance),
      getNativeBalance: jest.fn().mockResolvedValue(nativeBalance),
      estimateGasPrice: jest.fn().mockResolvedValue(1_000_000_000n),
      callSponsorGas,
      sendRawTransaction: jest.fn(),
    } as unknown as ElectroneumService;

    const cacheService = {
      checkRateLimit: jest
        .fn()
        .mockResolvedValue({ allowed: true, remaining: 19 }),
      getJson: jest.fn().mockResolvedValue(null),
      setJson: jest.fn().mockResolvedValue(undefined),
    } as unknown as CacheService;

    const userModel = spendingLimits
      ? {
          findOne: jest.fn().mockReturnValue({
            select: () => ({
              lean: () => ({
                exec: jest.fn().mockResolvedValue({ spendingLimits }),
              }),
            }),
          }),
        }
      : undefined;

    return {
      service: new RelayerService(
        configService,
        electroneumService,
        cacheService,
        feeConfigModel,
        sponsorshipModel,
        relayerWalletModel,
        userModel as unknown as Model<UserDocument>
      ),
      callSponsorGas,
    };
  }

  it("triggers exactly ONE gas drip for parallel requests with the same intentId", async () => {
    const { service, callSponsorGas } = buildService(50_000_000n);
    const input = {
      playerId: "usr_1",
      intentId: "same-intent-001",
      userWallet: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
      tokenAddress: "0x3187deAd7A2Bd6770F5Fe81495D1B715926AAe6e",
      amountBaseUnits: "10000000",
      feeInclusive: false,
    };

    const [first, second] = await Promise.all([
      service.sponsorGas(input),
      service.sponsorGas(input),
    ]);

    expect(callSponsorGas).toHaveBeenCalledTimes(1);
    expect([first.duplicate, second.duplicate].sort()).toEqual([false, true]);
  });

  it("rejects when stablecoin balance cannot cover principal + fee", async () => {
    const { service, callSponsorGas } = buildService(5_000_000n);

    await expect(
      service.sponsorGas({
        playerId: "usr_1",
        intentId: "low-balance-001",
        userWallet: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
        tokenAddress: "0x3187deAd7A2Bd6770F5Fe81495D1B715926AAe6e",
        amountBaseUnits: "10000000",
        feeInclusive: false,
      })
    ).rejects.toThrow(BadRequestException);
    expect(callSponsorGas).not.toHaveBeenCalled();
  });

  it("skips gas drip when wallet already holds enough ETN", async () => {
    const requiredGas = (140_000n * 1_000_000_000n * 115n) / 100n;
    const { service, callSponsorGas } = buildService(50_000_000n, requiredGas);

    const res = await service.sponsorGas({
      playerId: "usr_1",
      intentId: "sufficient-gas-001",
      userWallet: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
      tokenAddress: "0x3187deAd7A2Bd6770F5Fe81495D1B715926AAe6e",
      amountBaseUnits: "10000000",
      feeInclusive: false,
    });

    expect(callSponsorGas).not.toHaveBeenCalled();
    expect(res.status).toBe("sufficient");
    expect(res.gasDripWei).toBe("0");
    expect(res.txHash).toBeNull();
  });

  it("drips only the missing ETN deficit when wallet has partial gas", async () => {
    const partialBalance = 50_000_000_000_000n;
    const requiredGas = (140_000n * 1_000_000_000n * 115n) / 100n;
    const expectedDeficit = requiredGas - partialBalance;
    const { service, callSponsorGas } = buildService(
      50_000_000n,
      partialBalance
    );

    const res = await service.sponsorGas({
      playerId: "usr_1",
      intentId: "partial-gas-001",
      userWallet: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
      tokenAddress: "0x3187deAd7A2Bd6770F5Fe81495D1B715926AAe6e",
      amountBaseUnits: "10000000",
      feeInclusive: false,
    });

    expect(callSponsorGas).toHaveBeenCalledWith(
      expect.objectContaining({ gasAmountWei: expectedDeficit })
    );
    expect(res.status).toBe("dripped");
    expect(res.gasDripWei).toBe(expectedDeficit.toString());
  });

  it("rejects sponsorGas when total debit exceeds user perTxUsd spending limit", async () => {
    const { service, callSponsorGas } = buildService(50_000_000n, 0n, {
      perTxUsd: 5,
    });

    await expect(
      service.sponsorGas({
        playerId: "usr_1",
        intentId: "limit-exceeded-001",
        userWallet: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
        tokenAddress: "0x3187deAd7A2Bd6770F5Fe81495D1B715926AAe6e",
        amountBaseUnits: "10000000",
        feeInclusive: false,
      })
    ).rejects.toThrow(BadRequestException);
    expect(callSponsorGas).not.toHaveBeenCalled();
  });
});
