import type { ConfigService } from "@nestjs/config";
import { formatUnits, parseUnits, type Address } from "viem";
import type { AuthService } from "../auth/auth.service";
import type { ElectroneumService } from "../blockchain/electroneum.service";
import type { CacheService } from "../cache/cache.service";
import type { ContactsService } from "../contacts/contacts.service";
import { VERIFIED_HYPERLANE_ROUTES } from "../hyperlane/hyperlane.registry";
import type { HyperlaneService } from "../hyperlane/hyperlane.service";
import type { IndexerService } from "../indexer/indexer.service";
import type { PriceOracleService } from "../price-oracle/price-oracle.service";
import { calculateServiceFee } from "../relayer/fee-calculator";
import type { RelayerService } from "../relayer/relayer.service";
import { formatTrimmed } from "./ai-intent.helpers";
import {
  CURATED_MINI_APPS,
  annualGivingArgsSchema,
  explainTopicArgsSchema,
  historyArgsSchema,
  prepareBridgeArgsSchema,
  prepareTransferArgsSchema,
  resolveContactArgsSchema,
  saveContactArgsSchema,
  searchMiniAppsArgsSchema,
} from "./ai-tools";
import { evaluateTransferSafety } from "./ai-transfer-safety";
import type {
  AiBalanceCardData,
  AiBridgeQuoteCardData,
  AiGoalCardData,
  AiHistoryCardData,
  AiInlineCardData,
  AiMiniAppCardData,
  AiReceiveCardData,
  AiTransferConfirmCardData,
} from "./dto/ai-agent.dto";

const AI_BALANCES_CACHE_TTL_SECONDS = 15;

interface TrackedStablecoin {
  symbol: string;
  name: string;
  address: Address;
  decimals: number;
  priceSymbol: string;
}

export interface AiToolExecutorDeps {
  configService: ConfigService;
  cacheService: CacheService;
  electroneumService: ElectroneumService;
  priceOracleService: PriceOracleService;
  relayerService: RelayerService;
  contactsService: ContactsService;
  indexerService: IndexerService;
  hyperlaneService: HyperlaneService;
  authService: AuthService;
}

export class AiToolExecutor {
  constructor(private readonly deps: AiToolExecutorDeps) {}

  private getTrackedStablecoins(): TrackedStablecoin[] {
    if (this.deps.electroneumService.getNetwork() === "mainnet") {
      return VERIFIED_HYPERLANE_ROUTES.map((route) => ({
        symbol: route.symbol,
        name: route.name,
        address: route.electroneumRouter,
        decimals: route.decimals,
        priceSymbol: route.symbol.toUpperCase(),
      }));
    }

    const tokens: TrackedStablecoin[] = [];
    const usdcAddr = this.deps.configService
      .get<string>("TESTNET_USDC_ADDRESS")
      ?.trim();
    const usdtAddr = this.deps.configService
      .get<string>("TESTNET_USDT_ADDRESS")
      ?.trim();

    if (usdcAddr && /^0x[a-fA-F0-9]{40}$/.test(usdcAddr)) {
      tokens.push({
        symbol: "tUSDC",
        name: "Test USD Coin",
        address: usdcAddr as Address,
        decimals: 6,
        priceSymbol: "USDC",
      });
    }
    if (usdtAddr && /^0x[a-fA-F0-9]{40}$/.test(usdtAddr)) {
      tokens.push({
        symbol: "tUSDT",
        name: "Test Tether USD",
        address: usdtAddr as Address,
        decimals: 6,
        priceSymbol: "USDT",
      });
    }

    return tokens;
  }

  async executeTool(
    playerId: string,
    name: string,
    rawArgs: Record<string, unknown>
  ): Promise<{ reply: string; card?: AiInlineCardData }> {
    switch (name) {
      case "getBalances":
        return this.handleGetBalances(playerId);
      case "getReceiveInfo":
        return this.handleGetReceiveInfo(playerId);
      case "getTransactionHistory": {
        const parsed = historyArgsSchema.safeParse(rawArgs);
        return this.handleGetHistory(
          playerId,
          parsed.success ? parsed.data.limit : 5
        );
      }
      case "resolveContactOrHandle": {
        const parsed = resolveContactArgsSchema.safeParse(rawArgs);
        if (!parsed.success) {
          return {
            reply: "Please share an @handle, email, or 0x address to look up.",
          };
        }
        const result = await this.deps.contactsService.resolveContact(
          parsed.data.query,
          playerId
        );
        if (!result.found || !result.walletAddress) {
          return {
            reply: `I couldn't find an Ascent account matching "${parsed.data.query}".`,
          };
        }
        const label =
          result.nickname ??
          (result.handle ? `@${result.handle}` : result.walletAddress);
        return {
          reply: result.isExternal
            ? `That looks like an external wallet address (${result.walletAddress.slice(0, 6)}...${result.walletAddress.slice(-4)}). Double-check it before sending.`
            : `Found ${label} on Ascent (${result.walletAddress.slice(0, 6)}...${result.walletAddress.slice(-4)}).`,
        };
      }
      case "saveContactNickname": {
        const parsed = saveContactArgsSchema.safeParse(rawArgs);
        if (!parsed.success) {
          return {
            reply:
              'To save a contact, tell me the recipient and nickname — for example: "Save @alex as Mom".',
          };
        }
        try {
          const saved = await this.deps.contactsService.saveContact(
            playerId,
            parsed.data
          );
          return {
            reply: `Saved ${saved.nickname}! You can now say "Send 5 to ${saved.nickname}" anytime.`,
          };
        } catch (error) {
          return {
            reply:
              error instanceof Error
                ? error.message
                : `I couldn't save "${parsed.data.nickname}" right now.`,
          };
        }
      }
      case "listSavedContacts": {
        const { items } =
          await this.deps.contactsService.listSavedContacts(playerId);
        if (items.length === 0) {
          return {
            reply:
              'You haven\'t saved any contact nicknames yet. Try saying "Save @alex as Mom".',
          };
        }
        const summary = items
          .map((c) => `${c.nickname}${c.handle ? ` (@${c.handle})` : ""}`)
          .join(", ");
        return {
          reply: `Your saved contacts: ${summary}.`,
        };
      }
      case "prepareStablecoinTransfer": {
        const parsed = prepareTransferArgsSchema.safeParse(rawArgs);
        if (!parsed.success) {
          return {
            reply:
              'To draft a transfer, tell me the recipient (@handle or 0x address), amount, and token — for example: "Send 5 USDC to @alex".',
          };
        }
        return this.handlePrepareTransfer(playerId, parsed.data);
      }
      case "prepareHyperlaneBridge": {
        const parsed = prepareBridgeArgsSchema.safeParse(rawArgs);
        if (!parsed.success) {
          return {
            reply:
              "To quote a bridge, share the amount, token (USDC/USDT), and destination chain (Ethereum, Base, or Avalanche).",
          };
        }
        return this.handlePrepareBridge(playerId, parsed.data);
      }
      case "calculateAnnualGiving": {
        const parsed = annualGivingArgsSchema.safeParse(rawArgs);
        return this.handleAnnualGiving(
          playerId,
          parsed.success ? parsed.data.eligibleBalanceUsd : undefined
        );
      }
      case "searchMiniApps": {
        const parsed = searchMiniAppsArgsSchema.safeParse(rawArgs);
        const q = (parsed.success ? parsed.data.query : "").toLowerCase();
        const items = q
          ? CURATED_MINI_APPS.filter(
              (m) =>
                m.name.toLowerCase().includes(q) ||
                m.category.toLowerCase().includes(q) ||
                m.description.toLowerCase().includes(q)
            )
          : CURATED_MINI_APPS;
        if (items.length === 0) {
          return {
            reply:
              "The curated Ascent Mini-App Store is coming soon — no apps are published yet. Every listed app will be screened for everyday, interest-free finance.",
          };
        }
        const card: AiMiniAppCardData = {
          type: "mini_app",
          items,
        };
        return {
          reply:
            "Here are the curated ethical Mini-Apps available on Ascent — each screened for everyday, interest-free finance.",
          card,
        };
      }
      case "explainFinanceTopic": {
        const parsed = explainTopicArgsSchema.safeParse(rawArgs);
        const topic = parsed.success ? parsed.data.topic.toLowerCase() : "";
        if (topic.includes("fee") || topic.includes("gas")) {
          return {
            reply:
              "Ascent covers network gas ($0.00) and charges a transparent 10% Service Fee capped at $1.50 per stablecoin transfer. You can toggle Fee on Top or Fee Inclusive before signing.",
          };
        }
        return {
          reply:
            "Ascent is a self-custodial digital dollar wallet: you sign in with Google or Apple, keep full control of your funds with zero seed phrases, and pay $0.00 network gas.",
        };
      }
      default:
        return {
          reply:
            "I can help check balances, draft gasless transfers, view activity, quote bridges, or calculate a 2.5% on-chain impact contribution.",
        };
    }
  }

  private async handleGetBalances(
    playerId: string
  ): Promise<{ reply: string; card: AiBalanceCardData }> {
    const profile = await this.deps.authService.getProfile(playerId);
    const cacheKey = `ascent:ai:balances:${profile.walletAddress.toLowerCase()}`;
    const cachedCard =
      await this.deps.cacheService.getJson<AiBalanceCardData>(cacheKey);
    if (cachedCard) {
      return {
        reply: `Your total stablecoin balance is $${cachedCard.totalUsd}. Network gas is covered whenever you send.`,
        card: cachedCard,
      };
    }

    const tracked = this.getTrackedStablecoins();
    const oracle = await this.deps.priceOracleService.getPrices();

    let totalUsdNum = 0;
    const tokens = await Promise.all(
      tracked.map(async (token) => {
        const bal = await this.deps.electroneumService
          .getErc20Balance(token.address, profile.walletAddress as Address)
          .catch(() => 0n);
        const formatted = formatTrimmed(bal, token.decimals);
        const price = oracle.prices[token.priceSymbol] ?? 1;
        const usdNum = Number(formatUnits(bal, token.decimals)) * price;
        totalUsdNum += usdNum;
        return {
          symbol: token.symbol,
          name: token.name,
          address: token.address,
          decimals: token.decimals,
          balance: formatted,
          usdValue: usdNum.toFixed(2),
        };
      })
    );

    const totalUsd = totalUsdNum.toFixed(2);
    const card: AiBalanceCardData = {
      type: "balance",
      totalUsd,
      tokens,
    };

    await this.deps.cacheService.setJson(
      cacheKey,
      card,
      AI_BALANCES_CACHE_TTL_SECONDS
    );

    return {
      reply: `You have $${totalUsd} in stablecoins right now, and network gas is always covered when you send.`,
      card,
    };
  }

  private async handleGetReceiveInfo(
    playerId: string
  ): Promise<{ reply: string; card: AiReceiveCardData }> {
    const profile = await this.deps.authService.getProfile(playerId);
    const tracked = this.getTrackedStablecoins();
    const networkName =
      typeof this.deps.electroneumService.getChain === "function"
        ? this.deps.electroneumService.getChain().name
        : "Electroneum";
    const supportedTokens = tracked.map((t) => t.symbol);

    const card: AiReceiveCardData = {
      type: "receive",
      walletAddress: profile.walletAddress,
      ...(profile.handle ? { handle: profile.handle } : {}),
      ...(profile.email ? { email: profile.email } : {}),
      networkName,
      supportedTokens,
    };

    const reply = profile.handle
      ? `Use your wallet address for external transfers on ${networkName}. Your username @${profile.handle}${profile.email ? " and email" : ""} are for internal transfers between Ascent users only.`
      : `Use your wallet address for external transfers on ${networkName}${profile.email ? ". Your email is for internal transfers between Ascent users only" : ""}.`;
    return { reply, card };
  }

  private async handleGetHistory(
    playerId: string,
    limit: number
  ): Promise<{ reply: string; card: AiHistoryCardData }> {
    const history = await this.deps.indexerService.getUserTransactions(
      playerId,
      limit,
      0
    );
    const wallet = history.walletAddress.toLowerCase();

    const items = history.items
      .filter((tx) => tx.kind === "erc20_transfer")
      .slice(0, limit)
      .map((tx) => {
        const isSent = tx.from.toLowerCase() === wallet;
        const isServiceFee = Boolean(
          (tx as { isServiceFee?: boolean }).isServiceFee
        );
        const counterpartyLabel = (tx as { counterpartyLabel?: string })
          .counterpartyLabel;
        return {
          txHash: tx.txHash,
          direction: (isSent ? "sent" : "received") as "sent" | "received",
          counterparty: isSent ? tx.to : tx.from,
          ...(counterpartyLabel ? { counterpartyLabel } : {}),
          amountBaseUnits: tx.amountBaseUnits,
          tokenAddress: tx.tokenAddress,
          timestamp:
            tx.timestamp instanceof Date
              ? tx.timestamp.toISOString()
              : String(tx.timestamp),
          ...(isServiceFee ? { isServiceFee: true } : {}),
        };
      });

    return {
      reply:
        items.length > 0
          ? `Here are your ${items.length} most recent transfers.`
          : "You don't have any transfers yet. Whenever you send or receive, they'll show up right here.",
      card: { type: "history", items },
    };
  }

  private async handlePrepareTransfer(
    playerId: string,
    args: {
      recipient: string;
      amount: string;
      tokenSymbol?: string;
      feeInclusive: boolean;
    }
  ): Promise<{ reply: string; card?: AiTransferConfirmCardData }> {
    const profile = await this.deps.authService.getProfile(playerId);
    const tracked = this.getTrackedStablecoins();

    if (tracked.length === 0) {
      return {
        reply:
          "No active stablecoin contracts are configured for this network yet.",
      };
    }

    const feeConfig = await this.deps.relayerService.getFeeConfig();
    const computeFeeForToken = (candidate: TrackedStablecoin) => {
      const amountBaseUnits = parseUnits(args.amount, candidate.decimals);
      const scale = 10n ** BigInt(candidate.decimals);
      const cfgScale = 10n ** BigInt(feeConfig.decimals);
      const maxFeeScaled = (BigInt(feeConfig.maxFeeAmount) * scale) / cfgScale;
      const feeMath = calculateServiceFee({
        amountBaseUnits,
        feeBps: feeConfig.feeBps,
        maxFeeAmount: maxFeeScaled,
        feeInclusive: args.feeInclusive,
      });
      return { feeMath, maxFeeScaled };
    };

    let token: TrackedStablecoin | undefined;
    let userBalance: bigint | undefined;

    if (args.tokenSymbol) {
      const normalizedRequested = args.tokenSymbol.toUpperCase();
      token =
        tracked.find((t) => t.symbol.toUpperCase() === normalizedRequested) ??
        tracked.find(
          (t) =>
            (normalizedRequested === "USDC" && t.symbol === "tUSDC") ||
            (normalizedRequested === "USDT" && t.symbol === "tUSDT")
        ) ??
        tracked[0];
    } else {
      const balances = await Promise.all(
        tracked.map(async (candidate) => ({
          candidate,
          balance: await this.deps.electroneumService
            .getErc20Balance(candidate.address, profile.walletAddress as Address)
            .catch(() => 0n),
        }))
      );

      const covering = balances.find(
        ({ candidate, balance }) =>
          balance >= computeFeeForToken(candidate).feeMath.totalUserDebit
      );
      if (covering) {
        token = covering.candidate;
        userBalance = covering.balance;
      } else {
        const best = balances.reduce((prev, curr) =>
          curr.balance > prev.balance ? curr : prev
        );
        token = best.balance > 0n ? best.candidate : tracked[0];
        userBalance = best.balance > 0n ? best.balance : balances[0]?.balance;
      }
    }

    if (!token) {
      return {
        reply:
          "No active stablecoin contracts are configured for this network yet.",
      };
    }

    const contact = await this.deps.contactsService.resolveContact(
      args.recipient,
      playerId
    );
    if (!contact.found || !contact.walletAddress) {
      return {
        reply: `I couldn't find a wallet for "${args.recipient}". Double-check the nickname, @handle, email, or 0x address.`,
      };
    }

    const recent = await this.deps.contactsService
      .getRecentRecipients(playerId, 20)
      .catch(() => ({ items: [] }));
    const isNewRecipient = !recent.items.some(
      (r) => r.walletAddress.toLowerCase() === contact.walletAddress?.toLowerCase()
    );

    const { feeMath, maxFeeScaled } = computeFeeForToken(token);
    const amountBaseUnits = parseUnits(args.amount, token.decimals);

    if (userBalance === undefined) {
      userBalance = await this.deps.electroneumService
        .getErc20Balance(token.address, profile.walletAddress as Address)
        .catch(() => 0n);
    }

    const sufficientBalance = userBalance >= feeMath.totalUserDebit;
    const isCapped = feeMath.serviceFee === maxFeeScaled && maxFeeScaled > 0n;

    const safety = await evaluateTransferSafety({
      indexerService: this.deps.indexerService,
      playerId,
      walletAddress: profile.walletAddress,
      recipientAddress: contact.walletAddress,
      tokenDecimals: token.decimals,
      amountBaseUnits,
      totalUserDebit: feeMath.totalUserDebit,
      userBalance,
      isNewRecipient,
      spendingLimits: profile.spendingLimits,
    });

    if (!sufficientBalance) {
      safety.warnings.unshift(
        "Your current balance may not cover this total. Try Fee Inclusive or a smaller amount."
      );
    }

    const recipientLabel =
      contact.nickname ??
      (contact.handle ? `@${contact.handle}` : contact.name || undefined);

    const card: AiTransferConfirmCardData = {
      type: "transfer_confirm",
      tokenSymbol: token.symbol,
      tokenAddress: token.address,
      tokenDecimals: token.decimals,
      amount: args.amount,
      recipientAddress: contact.walletAddress,
      ...(recipientLabel ? { recipientLabel } : {}),
      isNewRecipient,
      feeInclusive: args.feeInclusive,
      feeBps: feeConfig.feeBps,
      serviceFee: formatTrimmed(feeMath.serviceFee, token.decimals),
      recipientReceives: formatTrimmed(feeMath.recipientReceives, token.decimals),
      totalUserDebit: formatTrimmed(feeMath.totalUserDebit, token.decimals),
      isCapped,
      sufficientBalance,
      ...(safety.limitExceeded ? { limitExceeded: true } : {}),
      ...(safety.warnings.length > 0
        ? { warning: safety.warnings[0] }
        : {}),
    };

    const recipientDisplay =
      recipientLabel ??
      `${contact.walletAddress.slice(0, 6)}...${contact.walletAddress.slice(-4)}`;

    return {
      reply: safety.limitExceeded
        ? safety.warnings[0]
        : `Ready to send ${card.recipientReceives} ${token.symbol} to ${recipientDisplay} with $0.00 gas. Review the card below and confirm with biometrics.`,
      card,
    };
  }

  private async handlePrepareBridge(
    playerId: string,
    args: {
      tokenSymbol: string;
      amount: string;
      destinationChain: string;
    }
  ): Promise<{ reply: string; card?: AiBridgeQuoteCardData }> {
    const profile = await this.deps.authService.getProfile(playerId);
    const symbol = args.tokenSymbol.replace(/^T/i, "").toUpperCase();
    try {
      const { routes } = await this.deps.hyperlaneService.getRoutes();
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
      const quote = await this.deps.hyperlaneService.quoteBridge({
        symbol: matchedRoute.symbol,
        direction: "outbound",
        remoteChain: args.destinationChain,
        amountBaseUnits,
        recipientAddress: profile.walletAddress,
      });

      return {
        reply: `Here's a Hyperlane bridge quote for ${args.amount} ${quote.symbol} to ${quote.destinationChain}. Full 1-tap bridging UI arrives with cross-chain execution.`,
        card: {
          type: "bridge_quote",
          tokenSymbol: quote.symbol,
          sourceChain: quote.sourceChain,
          destinationChain: quote.destinationChain,
          amount: args.amount,
          estimatedFeeWei: quote.interchainGasQuoteWei,
          summary: `Electroneum → ${quote.destinationChain} via Hyperlane Warp Route`,
        },
      };
    } catch {
      return {
        reply:
          "Hyperlane routes currently support USDC (Ethereum, Base, Avalanche) and USDT (Ethereum).",
      };
    }
  }

  private async handleAnnualGiving(
    playerId: string,
    overrideUsd?: number
  ): Promise<{ reply: string; card: AiGoalCardData }> {
    let eligibleUsd = overrideUsd;
    if (eligibleUsd === undefined) {
      const bal = await this.handleGetBalances(playerId);
      eligibleUsd = Number(bal.card.totalUsd);
    }
    const safeEligible = Math.max(
      0,
      Number.isFinite(eligibleUsd) ? eligibleUsd : 0
    );
    const annualGiving = safeEligible * 0.025;

    return {
      reply: `Based on $${safeEligible.toFixed(2)}, an optional 2.5% annual on-chain impact contribution is $${annualGiving.toFixed(2)}.`,
      card: {
        type: "goal",
        title: "On-Chain Impact Estimate (2.5%)",
        subtitle: "Zero-interest savings & community impact",
        eligibleUsd: safeEligible.toFixed(2),
        annualGivingUsd: annualGiving.toFixed(2),
        note: "Applies only to eligible balances held for a full year.",
      },
    };
  }
}
