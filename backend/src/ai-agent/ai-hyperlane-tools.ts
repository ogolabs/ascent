import type { ConfigService } from "@nestjs/config";
import { parseUnits } from "viem";
import type { AuthService } from "../auth/auth.service";
import type { ElectroneumService } from "../blockchain/electroneum.service";
import type { HyperlaneService } from "../hyperlane/hyperlane.service";
import type {
  AiBridgeQuoteCardData,
  AiPaymentLinkCardData,
} from "./dto/ai-agent.dto";

export interface AiHyperlaneToolDeps {
  configService: ConfigService;
  electroneumService: ElectroneumService;
  hyperlaneService: HyperlaneService;
  authService: AuthService;
}

const DEFAULT_PUBLIC_WEB_URL = "https://ascentwallet.com";
const DEFAULT_PAYMENT_LINK_TTL_HOURS = 72;

export async function handlePrepareBridge(
  deps: AiHyperlaneToolDeps,
  playerId: string,
  args: {
    tokenSymbol: string;
    amount: string;
    destinationChain: string;
  }
): Promise<{ reply: string; card?: AiBridgeQuoteCardData }> {
  const profile = await deps.authService.getProfile(playerId);
  const symbol = args.tokenSymbol.replace(/^T/i, "").toUpperCase();
  const network = deps.electroneumService.getNetwork();

  try {
    const { routes } = await deps.hyperlaneService.getRoutes();
    const matchedRoute = routes.find(
      (item) => item.symbol.toUpperCase() === symbol
    );
    if (!matchedRoute) {
      const supported = routes.map((r) => r.symbol).join(", ");
      return {
        reply: supported
          ? `Hyperlane bridge routes currently support ${supported}.`
          : "No Hyperlane bridge routes are available right now.",
      };
    }

    const amountBaseUnits = parseUnits(
      args.amount,
      matchedRoute.decimals
    ).toString();
    const quote = await deps.hyperlaneService.quoteBridge({
      symbol: matchedRoute.symbol,
      direction: "outbound",
      remoteChain: args.destinationChain,
      amountBaseUnits,
      recipientAddress: profile.walletAddress,
    });

    const destinationLabel =
      quote.destinationChain.charAt(0).toUpperCase() +
      quote.destinationChain.slice(1);

    const reply =
      network === "mainnet"
        ? `Ready to bridge ${args.amount} ${quote.symbol} to ${destinationLabel}. Review the route below and confirm with biometrics.`
        : `Here's a Hyperlane bridge preview for ${args.amount} ${quote.symbol} to ${destinationLabel}. Live execution is enabled on Electroneum Mainnet.`;

    return {
      reply,
      card: {
        type: "bridge_quote",
        tokenSymbol: quote.symbol,
        sourceChain: quote.sourceChain,
        destinationChain: quote.destinationChain,
        amount: args.amount,
        estimatedFeeWei: quote.interchainGasQuoteWei,
        summary: `Electroneum → ${destinationLabel} via Hyperlane Warp Route`,
        amountBaseUnits: quote.amountBaseUnits,
        recipientAddress: quote.recipientAddress,
        destinationDomain: quote.destinationDomain,
        quoteSource: quote.quoteSource,
        network,
        transactions: quote.transactions,
      },
    };
  } catch {
    return {
      reply:
        "Hyperlane routes currently support USDC (Ethereum, Base, Avalanche) and USDT (Ethereum).",
    };
  }
}

export async function handleCreatePaymentLink(
  deps: AiHyperlaneToolDeps,
  playerId: string,
  args: {
    tokenSymbol: string;
    amount: string;
    sourceChain: string;
    memo?: string;
  }
): Promise<{ reply: string; card?: AiPaymentLinkCardData }> {
  const profile = await deps.authService.getProfile(playerId);
  const symbol = args.tokenSymbol.replace(/^T/i, "").toUpperCase();
  const sourceChain = args.sourceChain.toLowerCase();

  try {
    const { routes } = await deps.hyperlaneService.getRoutes();
    const matchedRoute = routes.find(
      (item) => item.symbol.toUpperCase() === symbol
    );
    if (!matchedRoute) {
      const supported = routes.map((r) => r.symbol).join(", ");
      return {
        reply: supported
          ? `Cross-chain payment links currently support ${supported}.`
          : "No Hyperlane payment link routes are available right now.",
      };
    }

    const connection = matchedRoute.connections.find(
      (c) => c.chainName.toLowerCase() === sourceChain
    );
    if (!connection) {
      const allowedChains = matchedRoute.connections
        .map((c) => c.chainName)
        .join(", ");
      return {
        reply: `${matchedRoute.symbol} payment links currently support ${allowedChains}.`,
      };
    }

    const amountBaseUnits = parseUnits(
      args.amount,
      matchedRoute.decimals
    ).toString();
    const created = await deps.hyperlaneService.createPaymentIntent(playerId, {
      symbol: matchedRoute.symbol,
      sourceChain: connection.chainName,
      amountBaseUnits,
      recipientAddress: profile.walletAddress,
      ...(args.memo ? { memo: args.memo } : {}),
      expiresInHours: DEFAULT_PAYMENT_LINK_TTL_HOURS,
    });

    const baseWebUrl = (
      deps.configService.get<string>("PAYMENT_LINK_BASE_URL")?.trim() ||
      DEFAULT_PUBLIC_WEB_URL
    ).replace(/\/+$/, "");
    const shareUrl = `${baseWebUrl}/pay/${created.intentCode}`;
    const deepLink = `ascent://pay/${created.intentCode}`;
    const chainLabel =
      connection.chainName.charAt(0).toUpperCase() +
      connection.chainName.slice(1);

    return {
      reply: `Your payment request link for ${args.amount} ${matchedRoute.symbol} from ${chainLabel} is ready. Share or copy it below.`,
      card: {
        type: "payment_link",
        intentCode: created.intentCode,
        shareUrl,
        deepLink,
        symbol: matchedRoute.symbol,
        amount: args.amount,
        sourceChain: connection.chainName,
        recipientAddress: profile.walletAddress,
        ...(created.memo ? { memo: created.memo } : {}),
        expiresAt: created.expiresAt,
        status: created.status,
      },
    };
  } catch {
    return {
      reply:
        "I couldn't create that payment link right now. Please try again in a moment.",
    };
  }
}
