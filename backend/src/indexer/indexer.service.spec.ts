import { ConfigService } from "@nestjs/config";
import type { Model } from "mongoose";
import type { AuthService } from "../auth/auth.service";
import type { ElectroneumService } from "../blockchain/electroneum.service";
import { IndexerService } from "./indexer.service";
import type { IndexedTransactionDocument } from "./schemas/transaction.schema";

describe("IndexerService", () => {
  it("uses atomic upsert keyed by { txHash, logIndex } to avoid duplicate history rows", async () => {
    const exec = jest.fn().mockResolvedValue(null);
    const findOneAndUpdate = jest.fn().mockReturnValue({ exec });

    const service = new IndexerService(
      { get: () => undefined } as unknown as ConfigService,
      {} as unknown as ElectroneumService,
      {} as unknown as AuthService,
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
});
