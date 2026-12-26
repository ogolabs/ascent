import { randomBytes } from "node:crypto";
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";
import type { Address, Hex } from "viem";
import { User, type UserDocument } from "../auth/schemas/user.schema";
import { ElectroneumService } from "../blockchain/electroneum.service";
import { CacheService } from "../cache/cache.service";
import {
  ELECTRONEUM_HYPERLANE_CORE,
  HYPERLANE_ICA_ROUTER_V3_ABI,
  HYPERLANE_MAILBOX_ABI,
  HYPERLANE_WARP_ROUTER_ABI,
  VERIFIED_HYPERLANE_ROUTES,
  addressToBytes32,
  encodeErc20ApproveData,
  encodeIcaCallRemoteData,
  encodeTransferRemoteData,
  type WarpRouteDefinition,
} from "./hyperlane.registry";
import {
  CrossChainIntent,
  type CrossChainIntentDocument,
} from "./schemas/cross-chain-intent.schema";
import { WarpRoute, type WarpRouteDocument } from "./schemas/warp-route.schema";

const HYPERLANE_ROUTES_CACHE_KEY = "ascent:hyperlane:routes:v1";
const HYPERLANE_ROUTES_CACHE_TTL_SECONDS = 120;

@Injectable()
export class HyperlaneService {
  constructor(
    private readonly electroneumService: ElectroneumService,
    private readonly cacheService: CacheService,
    @InjectModel(WarpRoute.name)
    private readonly warpRouteModel: Model<WarpRouteDocument>,
    @InjectModel(CrossChainIntent.name)
    private readonly intentModel: Model<CrossChainIntentDocument>,
    @Optional()
    @InjectModel(User.name)
    private readonly userModel?: Model<UserDocument>
  ) {}

  async getRoutes(): Promise<{
    core: typeof ELECTRONEUM_HYPERLANE_CORE;
    routes: WarpRouteDefinition[];
  }> {
    const cached = await this.cacheService.getJson<{
      core: typeof ELECTRONEUM_HYPERLANE_CORE;
      routes: WarpRouteDefinition[];
    }>(HYPERLANE_ROUTES_CACHE_KEY);
    if (cached) {
      return cached;
    }

    const dbRoutes = await this.warpRouteModel
      .find({ enabled: true })
      .lean<WarpRoute[]>()
      .exec()
      .catch(() => [] as WarpRoute[]);

    const merged = new Map<string, WarpRouteDefinition>();
    for (const route of VERIFIED_HYPERLANE_ROUTES) {
      merged.set(route.routeKey, route);
    }
    for (const doc of dbRoutes) {
      merged.set(doc.routeKey, {
        routeKey: doc.routeKey,
        symbol: doc.symbol,
        name: doc.name,
        decimals: doc.decimals,
        electroneumRouter: doc.electroneumRouter as Address,
        standard: doc.standard,
        category: doc.category,
        enabled: doc.enabled,
        connections: doc.connections.map((conn) => ({
          chainName: conn.chainName,
          domainId: conn.domainId,
          routerAddress: conn.routerAddress as Address,
          collateralAddress: conn.collateralAddress as Address,
        })),
      });
    }

    const result = {
      core: ELECTRONEUM_HYPERLANE_CORE,
      routes: Array.from(merged.values()),
    };
    await this.cacheService.setJson(
      HYPERLANE_ROUTES_CACHE_KEY,
      result,
      HYPERLANE_ROUTES_CACHE_TTL_SECONDS
    );
    return result;
  }

  private async resolveRoute(symbol: string, remoteChain: string) {
    const { routes } = await this.getRoutes();
    const route = routes.find(
      (item) => item.symbol.toUpperCase() === symbol.toUpperCase()
    );
    if (!route) {
      throw new NotFoundException(`Hyperlane route not found for ${symbol}.`);
    }

    const connection = route.connections.find(
      (conn) => conn.chainName.toLowerCase() === remoteChain.toLowerCase()
    );
    if (!connection) {
      throw new BadRequestException(
        `${symbol} does not have an active Hyperlane connection to ${remoteChain}.`
      );
    }

    return { route, connection };
  }

  async quoteBridge(params: {
    symbol: string;
    direction: "outbound" | "inbound";
    remoteChain: string;
    amountBaseUnits: string;
    recipientAddress: string;
  }) {
    const { route, connection } = await this.resolveRoute(
      params.symbol,
      params.remoteChain
    );
    const amount = BigInt(params.amountBaseUnits);
    const recipient = params.recipientAddress as Address;

    if (params.direction === "outbound" && this.userModel) {
      const ascentUser = await this.userModel
        .findOne({ walletAddress: recipient.toLowerCase() })
        .select("_id")
        .lean()
        .exec();
      if (ascentUser) {
        throw new BadRequestException(
          "You cannot bridge to an Ascent wallet on another network because Ascent only supports Electroneum. Please use an external wallet or exchange 0x address."
        );
      }
    }

    const sourceChain =
      params.direction === "outbound" ? "electroneum" : connection.chainName;
    const destinationChain =
      params.direction === "outbound" ? connection.chainName : "electroneum";
    const destinationDomain =
      params.direction === "outbound"
        ? connection.domainId
        : ELECTRONEUM_HYPERLANE_CORE.domainId;
    const targetRouter =
      params.direction === "outbound"
        ? route.electroneumRouter
        : connection.routerAddress;

    let interchainGasQuoteWei = "0";
    let quoteSource: "onchain" | "estimate_unavailable" = "estimate_unavailable";

    if (params.direction === "outbound") {
      try {
        const fee = (await this.electroneumService.getPublicClient().readContract({
          address: route.electroneumRouter,
          abi: HYPERLANE_WARP_ROUTER_ABI,
          functionName: "quoteGasPayment",
          args: [connection.domainId],
        })) as bigint;
        interchainGasQuoteWei = fee.toString();
        quoteSource = "onchain";
      } catch {
        quoteSource = "estimate_unavailable";
      }
    }

    const transferRemoteData = encodeTransferRemoteData(
      destinationDomain,
      recipient,
      amount
    );

    const approveTx =
      params.direction === "inbound"
        ? {
            to: connection.collateralAddress,
            value: "0",
            data: encodeErc20ApproveData(connection.routerAddress, amount),
          }
        : null;

    return {
      symbol: route.symbol,
      decimals: route.decimals,
      direction: params.direction,
      sourceChain,
      destinationChain,
      destinationDomain,
      recipientAddress: recipient,
      recipientBytes32: addressToBytes32(recipient),
      amountBaseUnits: amount.toString(),
      interchainGasQuoteWei,
      quoteSource,
      transactions: [
        ...(approveTx ? [approveTx] : []),
        {
          to: targetRouter,
          value: interchainGasQuoteWei,
          data: transferRemoteData,
        },
      ],
    };
  }

  async getMessageStatus(messageId: string) {
    if (!/^0x[a-fA-F0-9]{64}$/.test(messageId)) {
      throw new BadRequestException("messageId must be a 32-byte 0x hex string.");
    }

    let delivered = false;
    let checkedOnChain = false;

    try {
      delivered = (await this.electroneumService.getPublicClient().readContract({
        address: ELECTRONEUM_HYPERLANE_CORE.mailbox,
        abi: HYPERLANE_MAILBOX_ABI,
        functionName: "delivered",
        args: [messageId as Hex],
      })) as boolean;
      checkedOnChain = true;
    } catch {
      checkedOnChain = false;
    }

    return {
      messageId,
      delivered,
      checkedOnChain,
      explorerUrl: `https://explorer.hyperlane.xyz/message/${messageId}`,
    };
  }

  async createPaymentIntent(
    creatorPlayerId: string,
    params: {
      symbol: string;
      sourceChain: string;
      amountBaseUnits: string;
      recipientAddress: string;
      memo?: string;
      expiresInHours: number;
    }
  ) {
    const { route, connection } = await this.resolveRoute(
      params.symbol,
      params.sourceChain
    );

    const intentCode = randomBytes(6).toString("hex");
    const expiresAt = new Date(
      Date.now() + params.expiresInHours * 60 * 60 * 1000
    );

    const created = await this.intentModel.create({
      intentCode,
      creatorPlayerId,
      recipientAddress: params.recipientAddress.toLowerCase(),
      sourceChain: connection.chainName,
      sourceDomain: connection.domainId,
      symbol: route.symbol,
      amountBaseUnits: params.amountBaseUnits,
      memo: params.memo,
      status: "open",
      expiresAt,
    });

    const quote = await this.quoteBridge({
      symbol: route.symbol,
      direction: "inbound",
      remoteChain: connection.chainName,
      amountBaseUnits: params.amountBaseUnits,
      recipientAddress: params.recipientAddress,
    });

    return {
      intentCode: created.intentCode,
      status: created.status,
      expiresAt: created.expiresAt.toISOString(),
      memo: created.memo,
      route: quote,
    };
  }

  async recordPaymentIntentSubmission(
    intentCode: string,
    params: { messageId: string; sourceTxHash?: string }
  ) {
    const intent = await this.intentModel
      .findOne({ intentCode })
      .lean<CrossChainIntent>()
      .exec();

    if (!intent) {
      throw new NotFoundException("Payment intent not found.");
    }

    const isExpired =
      intent.status === "open" && intent.expiresAt.getTime() < Date.now();
    if (isExpired || intent.status === "expired") {
      throw new BadRequestException("This payment link has expired.");
    }

    if (intent.status === "delivered") {
      return {
        intentCode: intent.intentCode,
        status: "delivered" as const,
        messageId: intent.messageId ?? params.messageId,
      };
    }

    if (intent.status === "submitted") {
      if (
        intent.messageId &&
        intent.messageId.toLowerCase() !== params.messageId.toLowerCase()
      ) {
        throw new BadRequestException(
          "This payment link has already been submitted with a different message ID."
        );
      }
      return {
        intentCode: intent.intentCode,
        status: "submitted" as const,
        messageId: intent.messageId ?? params.messageId,
      };
    }

    await this.intentModel
      .updateOne(
        { intentCode, status: "open" },
        { $set: { status: "submitted", messageId: params.messageId } }
      )
      .exec();

    return {
      intentCode: intent.intentCode,
      status: "submitted" as const,
      messageId: params.messageId,
    };
  }

  async getPaymentIntent(intentCode: string) {
    const intent = await this.intentModel
      .findOne({ intentCode })
      .lean<CrossChainIntent>()
      .exec();

    if (!intent) {
      throw new NotFoundException("Payment intent not found.");
    }

    const isExpired =
      intent.status === "open" && intent.expiresAt.getTime() < Date.now();
    let status = isExpired ? "expired" : intent.status;

    if (status === "submitted" && intent.messageId) {
      const msgStatus = await this.getMessageStatus(intent.messageId).catch(
        () => null
      );
      if (msgStatus?.delivered) {
        status = "delivered";
        await this.intentModel
          .updateOne({ intentCode }, { $set: { status: "delivered" } })
          .exec()
          .catch(() => undefined);
      }
    }

    const route = await this.quoteBridge({
      symbol: intent.symbol,
      direction: "inbound",
      remoteChain: intent.sourceChain,
      amountBaseUnits: intent.amountBaseUnits,
      recipientAddress: intent.recipientAddress,
    });

    return {
      intentCode: intent.intentCode,
      status,
      expiresAt: intent.expiresAt.toISOString(),
      memo: intent.memo,
      messageId: intent.messageId,
      route,
    };
  }

  async getInterchainAccountAddress(
    destinationDomain: number,
    ownerAddress: string
  ) {
    if (!Number.isInteger(destinationDomain) || destinationDomain <= 0) {
      throw new BadRequestException("destinationDomain must be a positive integer.");
    }
    if (!/^0x[a-fA-F0-9]{40}$/.test(ownerAddress)) {
      throw new BadRequestException("ownerAddress must be a valid EVM address.");
    }

    let interchainAccount: Address | null = null;
    try {
      interchainAccount = (await this.electroneumService
        .getPublicClient()
        .readContract({
          address: ELECTRONEUM_HYPERLANE_CORE.interchainAccountRouterV3,
          abi: HYPERLANE_ICA_ROUTER_V3_ABI,
          functionName: "getRemoteInterchainAccount",
          args: [destinationDomain, ownerAddress as Address],
        })) as Address;
    } catch {
      interchainAccount = null;
    }

    return {
      routerV3: ELECTRONEUM_HYPERLANE_CORE.interchainAccountRouterV3,
      originDomain: ELECTRONEUM_HYPERLANE_CORE.domainId,
      destinationDomain,
      ownerAddress,
      interchainAccount,
    };
  }

  async previewIcaCall(params: {
    destinationDomain: number;
    ownerAddress: string;
    calls: { to: string; value: string; data: string }[];
  }) {
    const account = await this.getInterchainAccountAddress(
      params.destinationDomain,
      params.ownerAddress
    );

    const calldata = encodeIcaCallRemoteData(
      params.destinationDomain,
      params.calls.map((call) => ({
        to: call.to as Address,
        value: BigInt(call.value),
        data: call.data as Hex,
      }))
    );

    return {
      ...account,
      transaction: {
        to: ELECTRONEUM_HYPERLANE_CORE.interchainAccountRouterV3,
        value: "0",
        data: calldata,
      },
    };
  }
}
