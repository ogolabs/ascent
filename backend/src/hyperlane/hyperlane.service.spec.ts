import { BadRequestException } from "@nestjs/common";
import type { Model } from "mongoose";
import type { UserDocument } from "../auth/schemas/user.schema";
import type { ElectroneumService } from "../blockchain/electroneum.service";
import type { CacheService } from "../cache/cache.service";
import {
  ELECTRONEUM_HYPERLANE_CORE,
  addressToBytes32,
} from "./hyperlane.registry";
import { HyperlaneService } from "./hyperlane.service";
import type { CrossChainIntentDocument } from "./schemas/cross-chain-intent.schema";
import type { WarpRouteDocument } from "./schemas/warp-route.schema";

describe("HyperlaneService", () => {
  function buildService(ascentWallets: string[] = []) {
    const readContract = jest.fn().mockRejectedValue(new Error("offline"));
    const electroneumService = {
      getPublicClient: () => ({ readContract }),
    } as unknown as ElectroneumService;

    const warpRouteModel = {
      find: jest.fn().mockReturnValue({
        lean: () => ({ exec: jest.fn().mockResolvedValue([]) }),
      }),
    } as unknown as Model<WarpRouteDocument>;

    const intentModel = {
      create: jest.fn(async (data) => data),
      findOne: jest.fn(),
    } as unknown as Model<CrossChainIntentDocument>;

    const userModel = {
      findOne: jest.fn((filter: { walletAddress: string }) => ({
        select: () => ({
          lean: () => ({
            exec: jest.fn().mockResolvedValue(
              ascentWallets
                .map((w) => w.toLowerCase())
                .includes(filter.walletAddress.toLowerCase())
                ? { _id: "usr_ascent" }
                : null
            ),
          }),
        }),
      })),
    } as unknown as Model<UserDocument>;

    const cacheService = {
      getJson: jest.fn().mockResolvedValue(null),
      setJson: jest.fn().mockResolvedValue(undefined),
    } as unknown as CacheService;

    return new HyperlaneService(
      electroneumService,
      cacheService,
      warpRouteModel,
      intentModel,
      userModel
    );
  }

  it("returns verified Electroneum core contracts and USDC/USDT Warp Routes", async () => {
    const service = buildService();
    const result = await service.getRoutes();

    expect(result.core.mailbox).toBe(ELECTRONEUM_HYPERLANE_CORE.mailbox);
    expect(result.routes.map((r) => r.symbol)).toEqual(["USDC", "USDT"]);
  });

  it("left-pads EVM addresses to 32-byte Hyperlane recipients and builds bridge calldata", async () => {
    const service = buildService();
    const padded = addressToBytes32("0x71C7656EC7ab88b098defB751B7401B5f6d8976F");
    expect(padded).toHaveLength(66);

    const quote = await service.quoteBridge({
      symbol: "USDC",
      direction: "inbound",
      remoteChain: "base",
      amountBaseUnits: "25000000",
      recipientAddress: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
    });

    expect(quote.destinationDomain).toBe(52014);
    expect(quote.transactions).toHaveLength(2); // approve + transferRemote
    expect(quote.transactions[1].data.startsWith("0x")).toBe(true);
  });

  it("creates cross-chain payment intent with prebuilt inbound Base->Electroneum route", async () => {
    const service = buildService();
    const intent = await service.createPaymentIntent("usr_1", {
      symbol: "USDC",
      sourceChain: "base",
      amountBaseUnits: "10000000",
      recipientAddress: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
      memo: "Family support",
      expiresInHours: 24,
    });

    expect(intent.intentCode).toHaveLength(12);
    expect(intent.route.sourceChain).toBe("base");
    expect(intent.route.destinationChain).toBe("electroneum");
  });

  it("builds Interchain Account V3 remote call preview", async () => {
    const service = buildService();
    const preview = await service.previewIcaCall({
      destinationDomain: 8453,
      ownerAddress: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
      calls: [
        {
          to: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
          value: "0",
          data: "0x",
        },
      ],
    });

    expect(preview.routerV3).toBe(
      ELECTRONEUM_HYPERLANE_CORE.interchainAccountRouterV3
    );
    expect(preview.transaction.to).toBe(
      ELECTRONEUM_HYPERLANE_CORE.interchainAccountRouterV3
    );
  });

  it("blocks outbound quotes to Ascent wallets while allowing inbound quotes", async () => {
    const ascentWallet = "0x9c10728045b739603940a1996564934c283cd104";
    const service = buildService([ascentWallet]);

    await expect(
      service.quoteBridge({
        symbol: "USDC",
        direction: "outbound",
        remoteChain: "base",
        amountBaseUnits: "10000000",
        recipientAddress: ascentWallet,
      })
    ).rejects.toBeInstanceOf(BadRequestException);

    const inbound = await service.quoteBridge({
      symbol: "USDC",
      direction: "inbound",
      remoteChain: "base",
      amountBaseUnits: "10000000",
      recipientAddress: ascentWallet,
    });
    expect(inbound.destinationChain).toBe("electroneum");
    expect(inbound.recipientAddress.toLowerCase()).toBe(ascentWallet);
  });
});
