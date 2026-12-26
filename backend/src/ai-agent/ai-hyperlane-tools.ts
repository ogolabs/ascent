import type { ConfigService } from "@nestjs/config";
import { parseUnits } from "viem";
import type { AuthService } from "../auth/auth.service";
import type { ElectroneumService } from "../blockchain/electroneum.service";
import type { ContactsService } from "../contacts/contacts.service";
import type { HyperlaneService } from "../hyperlane/hyperlane.service";
import type {
  AiBridgeQuoteCardData,
  AiPaymentLinkCardData,
} from "./dto/ai-agent.dto";

export interface AiHyperlaneToolDeps {
  configService: ConfigService;
  electroneumService: ElectroneumService;
  contactsService: ContactsService;
  hyperlaneService: HyperlaneService;
  authService: AuthService;
}

const EVM_ADDRESS_REGEX = /^0x[a-fA-F0-9]{40}$/;

const DEFAULT_PUBLIC_WEB_URL = "https://ascentwallet.com";
const DEFAULT_PAYMENT_LINK_TTL_HOURS = 72;

export async function handlePrepareBridge(
  deps: AiHyperlaneToolDeps,
  playerId: string,
  args: {
    tokenSymbol: string;
    amount: string;
    destinationChain: string;
    recipientAddress?: string;
  }
): Promise<{ reply: string; card?: AiBridgeQuoteCardData }> {
  const profile = await deps.authService.getProfile(playerId);
  const symbol = args.tokenSymbol.replace(/^T/i, "").toUpperCase();
  const network = deps.electroneumService.getNetwork();
  const destinationLabel =
    args.destinationChain.charAt(0).toUpperCase() +
    args.destinationChain.slice(1);

  const rawRecipient = args.recipientAddress?.trim();
  if (!rawRecipient) {
    return {
      reply: `To bridge ${args.amount} ${symbol} to ${destinationLabel}, please provide the external 0x wallet or exchange address on ${destinationLabel} that should receive it. Never bridge to an Ascent wallet on another network — Ascent only supports Electroneum.`,
    };
  }

  if (!EVM_ADDRESS_REGEX.test(rawRecipient)) {
    return {
      reply: `You cannot bridge to an Ascent @handle, email, or Ascent wallet on another network because Ascent only supports Electroneum. Please provide an external 0x wallet or exchange address on ${destinationLabel}.`,
    };
  }

  if (rawRecipient.toLowerCase() === profile.walletAddress.toLowerCase()) {
    return {
      reply: `Blocked: that address belongs to an Ascent wallet. Because Ascent only supports Electroneum, bridging to an Ascent wallet on ${destinationLabel} would make those funds inaccessible in Ascent. Please use an external wallet or exchange 0x address.`,
    };
  }

  const resolved = await deps.contactsService
    .resolveContact(rawRecipient, playerId)
    .catch(() => null);
  if (resolved?.found && !resolved.isExternal) {
    return {
      reply: `Blocked: that address belongs to an Ascent wallet. Because Ascent only supports Electroneum, bridging to an Ascent wallet on ${destinationLabel} would make those funds inaccessible in Ascent. Please use an external wallet or exchange 0x address.`,
    };
  }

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
      recipientAddress: rawRecipient,
    });

    const quotedDestinationLabel =
      quote.destinationChain.charAt(0).toUpperCase() +
      quote.destinationChain.slice(1);

    const reply =
      network === "mainnet"
        ? `Ready to bridge ${args.amount} ${quote.symbol} to ${quotedDestinationLabel}. Double-check the external destination address below and confirm with biometrics.`
        : `Here's a Hyperlane bridge preview for ${args.amount} ${quote.symbol} to ${quotedDestinationLabel}. Live execution is enabled on Electroneum Mainnet.`;

    return {
      reply,
      card: {
        type: "bridge_quote",
        tokenSymbol: quote.symbol,
        sourceChain: quote.sourceChain,
        destinationChain: quote.destinationChain,
        amount: args.amount,
        estimatedFeeWei: quote.interchainGasQuoteWei,
        summary: `Electroneum → ${quotedDestinationLabel} via Hyperlane Warp Route`,
        amountBaseUnits: quote.amountBaseUnits,
        recipientAddress: quote.recipientAddress,
        destinationDomain: quote.destinationDomain,
        quoteSource: quote.quoteSource,
        network,
        transactions: quote.transactions,
      },
    };
  } catch (err) {
    if (
      err instanceof Error &&
      err.message.toLowerCase().includes("ascent wallet")
    ) {
      return { reply: err.message };
    }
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
    purpose?: "fund" | "request";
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

    const purpose = args.purpose ?? "request";
    const reply =
      purpose === "fund"
        ? `Your ${chainLabel} → Electroneum funding link for ${args.amount} ${matchedRoute.symbol} is ready. Open it in your browser to connect your external wallet and bridge into Ascent.`
        : `Your payment request link for ${args.amount} ${matchedRoute.symbol} from ${chainLabel} is ready. Share or copy it below.`;

    return {
      reply,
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
        purpose,
      },
    };
  } catch {
    return {
      reply:
        "I couldn't create that payment link right now. Please try again in a moment.",
    };
  }
}
