import { ConfigService } from "@nestjs/config";
import type { Model } from "mongoose";
import type { AuthService } from "../auth/auth.service";
import type { UserDocument } from "../auth/schemas/user.schema";
import type { ElectroneumService } from "../blockchain/electroneum.service";
import type { CacheService } from "../cache/cache.service";
import type { SavedContactDocument } from "../contacts/schemas/saved-contact.schema";
import { IndexerService } from "./indexer.service";
import type { IndexedTransactionDocument } from "./schemas/transaction.schema";

describe("IndexerService", () => {
  function buildCacheMock() {
    const store = new Map<string, unknown>();
    return {
      getJson: jest.fn(async (key: string) => store.get(key) ?? null),
      setJson: jest.fn(async (key: string, value: unknown) => {
        store.set(key, value);
      }),
      delete: jest.fn(async (key: string) => {
        store.delete(key);
      }),
    } as unknown as CacheService;
  }

  it("uses atomic upsert keyed by { txHash, logIndex } to avoid duplicate history rows", async () => {
    const exec = jest.fn().mockResolvedValue(null);
    const findOneAndUpdate = jest.fn().mockReturnValue({ exec });

    const service = new IndexerService(
      { get: () => undefined } as unknown as ConfigService,
      {} as unknown as ElectroneumService,
      {} as unknown as AuthService,
      buildCacheMock(),
      { findOneAndUpdate } as unknown as Model<IndexedTransactionDocument>
    );

    await service.recordEvent({
      txHash: "0xABCDEF",
      logIndex: 3,
      blockNumber: 100,
      kind: "erc20_transfer",
      tokenAddress: "0x3187deAd7A2Bd6770F5Fe81495D1B715926AAe6e",
      from: "0x1111111111111111111111111111111111111111",
      to: "0x2222222222222222222222222222222222222222",
      amountBaseUnits: "5000000",
      chainId: 52014,
    });

    expect(findOneAndUpdate).toHaveBeenCalledWith(
      { txHash: "0xabcdef", logIndex: 3 },
      expect.objectContaining({
        $setOnInsert: expect.objectContaining({
          txHash: "0xabcdef",
          logIndex: 3,
          blockNumber: 100,
          kind: "erc20_transfer",
        }),
      }),
      { upsert: true, new: false }
    );
  });

  it("throttles syncRecentIfStale within the cache window and runs getLogs on cold cache", async () => {
    const getBlockNumber = jest.fn().mockResolvedValue(10_000n);
    const getLogs = jest.fn().mockResolvedValue([]);
    const getBlock = jest.fn().mockResolvedValue({ timestamp: 1_700_000_000n });
    const cache = buildCacheMock();

    const service = new IndexerService(
      {
        get: (key: string) =>
          key === "TESTNET_USDC_ADDRESS"
            ? "0x40f108f252ee156Af27F91907087A32cB90ECB53"
            : undefined,
      } as unknown as ConfigService,
      {
        getChain: () => ({ id: 5201420 }),
        getNetwork: () => "testnet",
        getPublicClient: () => ({ getBlockNumber, getLogs, getBlock }),
      } as unknown as ElectroneumService,
      {} as unknown as AuthService,
      cache,
      {} as unknown as Model<IndexedTransactionDocument>
    );

    await service.syncRecentIfStale();
    await service.syncRecentIfStale();

    expect(getBlockNumber).toHaveBeenCalledTimes(1);
    expect(getLogs).toHaveBeenCalledTimes(1);
  });

  it("flags transfers sent to TREASURY_ADDRESS with isServiceFee: true", async () => {
    const treasury = "0xa748409456180ccb70FA34e8ee276297B9A2a1cC";
    const rows = [
      {
        txHash: "0x1",
        logIndex: 0,
        blockNumber: 100,
        kind: "erc20_transfer",
        tokenAddress: "0x40f108f252ee156Af27F91907087A32cB90ECB53",
        from: "0x9c10728045b739603940a1996564934c283cd104",
        to: treasury.toLowerCase(),
        amountBaseUnits: "500000",
        chainId: 5201420,
        timestamp: new Date(),
      },
      {
        txHash: "0x2",
        logIndex: 0,
        blockNumber: 100,
        kind: "erc20_transfer",
        tokenAddress: "0x40f108f252ee156Af27F91907087A32cB90ECB53",
        from: "0x9c10728045b739603940a1996564934c283cd104",
        to: "0x71c7656ec7ab88b098defb751b7401b5f6d8976f",
        amountBaseUnits: "5000000",
        chainId: 5201420,
        timestamp: new Date(),
      },
    ];

    const txModel = {
      find: jest.fn().mockReturnValue({
        sort: () => ({
          skip: () => ({
            limit: () => ({
              lean: () => ({
                exec: jest.fn().mockResolvedValue(rows),
              }),
            }),
          }),
        }),
      }),
    } as unknown as Model<IndexedTransactionDocument>;

    const service = new IndexerService(
      {
        get: (key: string) => (key === "TREASURY_ADDRESS" ? treasury : undefined),
      } as unknown as ConfigService,
      {} as unknown as ElectroneumService,
      {
        getProfile: jest.fn().mockResolvedValue({
          walletAddress: "0x9c10728045b739603940a1996564934c283cd104",
        }),
      } as unknown as AuthService,
      buildCacheMock(),
      txModel
    );

    const res = await service.getUserTransactions("usr_1", 10, 0);
    expect(res.items[0].isServiceFee).toBe(true);
    expect(res.items[1].isServiceFee).toBe(false);
  });

  it("enriches counterpartyLabel with saved nickname prioritized over @handle", async () => {
    const counterparty = "0x71c7656ec7ab88b098defb751b7401b5f6d8976f";
    const rows = [
      {
        txHash: "0x3",
        logIndex: 0,
        blockNumber: 120,
        kind: "erc20_transfer",
        tokenAddress: "0x40f108f252ee156Af27F91907087A32cB90ECB53",
        from: "0x9c10728045b739603940a1996564934c283cd104",
        to: counterparty,
        amountBaseUnits: "5000000",
        chainId: 5201420,
        timestamp: new Date(),
      },
    ];

    const txModel = {
      find: jest.fn().mockReturnValue({
        sort: () => ({
          skip: () => ({
            limit: () => ({
              lean: () => ({
                exec: jest.fn().mockResolvedValue(rows),
              }),
            }),
          }),
        }),
      }),
    } as unknown as Model<IndexedTransactionDocument>;

    const userModel = {
      find: jest.fn().mockReturnValue({
        select: () => ({
          lean: () => ({
            exec: jest.fn().mockResolvedValue([
              { walletAddress: counterparty, handle: "amina_yusuf" },
            ]),
          }),
        }),
      }),
    };

    const savedContactModel = {
      find: jest.fn().mockReturnValue({
        select: () => ({
          lean: () => ({
            exec: jest.fn().mockResolvedValue([
              { walletAddress: counterparty, nickname: "Mom" },
            ]),
          }),
        }),
      }),
    };

    const service = new IndexerService(
      { get: () => undefined } as unknown as ConfigService,
      {} as unknown as ElectroneumService,
      {
        getProfile: jest.fn().mockResolvedValue({
          walletAddress: "0x9c10728045b739603940a1996564934c283cd104",
        }),
      } as unknown as AuthService,
      buildCacheMock(),
      txModel,
      userModel as unknown as Model<UserDocument>,
      savedContactModel as unknown as Model<SavedContactDocument>
    );

    const res = await service.getUserTransactions("usr_1", 10, 0);
    expect(res.items[0].counterpartyLabel).toBe("Mom");
  });
});
