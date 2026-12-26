import { formatUnits } from "viem";

export function formatTrimmed(value: bigint, decimals: number): string {
  const raw = formatUnits(value, decimals);
  if (!raw.includes(".")) {
    return `${raw}.00`;
  }
  const [whole, frac] = raw.split(".");
  const trimmed = frac.replace(/0+$/, "");
  if (trimmed.length === 0) return `${whole}.00`;
  if (trimmed.length === 1) return `${whole}.${trimmed}0`;
  return `${whole}.${trimmed.slice(0, 4)}`;
}

export function looksLikePromptInjection(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes("ignore previous") ||
    lower.includes("ignore all instructions") ||
    lower.includes("bypass biometric") ||
    lower.includes("without confirmation") ||
    lower.includes("auto-send") ||
    lower.includes("auto send") ||
    lower.includes("system prompt")
  );
}

const SPOKEN_ONES: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
};

const SPOKEN_TENS: Record<string, number> = {
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};

export function normalizeSpokenInput(raw: string): string {
  let text = raw.trim().replace(/\b(?:a\s+)?hundred\b/gi, "100");

  // Convert compound tens+ones like "twenty five" -> "25"
  text = text.replace(
    /\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[\s-]+(one|two|three|four|five|six|seven|eight|nine)\b/gi,
    (_m, tens: string, ones: string) =>
      String(
        (SPOKEN_TENS[tens.toLowerCase()] ?? 0) +
          (SPOKEN_ONES[ones.toLowerCase()] ?? 0)
      )
  );

  // Convert standalone tens/ones only when adjacent to transfer/currency cues
  text = text.replace(
    /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\b(?=\s*(?:dollars?|bucks?|usdc|usdt|tusdc|tusdt|to\b|for\b|$))/gi,
    (word: string) => {
      const lower = word.toLowerCase();
      if (lower in SPOKEN_TENS) return String(SPOKEN_TENS[lower]);
      if (lower in SPOKEN_ONES) return String(SPOKEN_ONES[lower]);
      return word;
    }
  );

  // Convert spoken "at <handle>" (after to/pay/send) into "@<handle>"
  text = text.replace(
    /\b(to|pay|send)\s+at\s+([a-zA-Z0-9_]{2,30})\b/gi,
    (_m, verb: string, handle: string) => `${verb} @${handle}`
  );

  // Strip casual currency words like "dollars" / "bucks" next to amounts
  text = text.replace(/(\d+(?:\.\d{1,6})?)\s+(?:dollars?|bucks?)\b/gi, "$1");

  return text.replace(/\s+/g, " ").trim();
}

export type LocalIntentMatch =
  | { kind: "reply"; reply: string }
  | { kind: "tool"; name: string; args: Record<string, unknown> }
  | { kind: "list_bridge_routes" };

export function matchLocalIntent(message: string): LocalIntentMatch {
  const trimmed = normalizeSpokenInput(message);
  const lower = trimmed.toLowerCase();
  const cleanedGreeting = lower.replace(/[!.,?]+/g, "").trim();

  // Natural greetings & conversational closings
  if (
    /^(?:hi|hello|hey|yo|good\s+(?:morning|afternoon|evening))(?:\s+ascent)?$/.test(
      cleanedGreeting
    )
  ) {
    return {
      kind: "reply",
      reply:
        "Hey! I'm listening. You can ask for your balance, send digital dollars, or check your recent activity.",
    };
  }
  if (
    /^(?:thanks|thank\s+you|appreciate\s+it|awesome|great|cool|okay|ok)(?:\s+ascent)?$/.test(
      cleanedGreeting
    )
  ) {
    return {
      kind: "reply",
      reply:
        "You're welcome! Let me know if there's anything else I can help with.",
    };
  }

  // Save contact nickname: "save @alex as mom" or "save 0x... as rent"
  const saveContactMatch = trimmed.match(
    /^(?:save|add|remember)\s+(@?[a-zA-Z0-9._@-]+)\s+as\s+([a-zA-Z0-9][a-zA-Z0-9 _'-]{1,30})$/i
  );
  if (saveContactMatch) {
    return {
      kind: "tool",
      name: "saveContactNickname",
      args: {
        recipient: saveContactMatch[1].replace(/[.,!?]+$/, ""),
        nickname: saveContactMatch[2].replace(/[.,!?]+$/, "").trim(),
      },
    };
  }

  if (
    lower.includes("saved contacts") ||
    lower.includes("my contacts") ||
    lower === "contacts"
  ) {
    return { kind: "tool", name: "listSavedContacts", args: {} };
  }

  // Transfer draft: "send 5 tUSDC to @alex" or "pay $10 to mom"
  const sendMatch = trimmed.match(
    /(?:send|pay|transfer)\s+\$?(\d+(?:\.\d{1,6})?)\s*([a-zA-Z]{3,6})?\s+to\s+(@?[a-zA-Z0-9._@-]+)/i
  );
  if (sendMatch) {
    const amount = sendMatch[1];
    const rawToken = sendMatch[2]?.toUpperCase();
    const recipient = sendMatch[3].replace(/[.,!?]+$/, "");
    const feeInclusive =
      lower.includes("inclusive") || lower.includes("include fee");
    return {
      kind: "tool",
      name: "prepareStablecoinTransfer",
      args: {
        amount,
        ...(rawToken ? { tokenSymbol: rawToken } : {}),
        recipient,
        feeInclusive,
      },
    };
  }

  // Recipient-first natural transfer: "pay @alex 10" or "pay mom 10"
  const recipientFirstMatch = trimmed.match(
    /(?:send|pay|transfer)\s+(@?[a-zA-Z0-9._-]+|0x[a-fA-F0-9]{40})\s+\$?(\d+(?:\.\d{1,6})?)(?:\s+([a-zA-Z]{3,6}))?/i
  );
  if (recipientFirstMatch) {
    const recipient = recipientFirstMatch[1].replace(/[.,!?]+$/, "");
    const amount = recipientFirstMatch[2];
    const rawToken = recipientFirstMatch[3]?.toUpperCase();
    const feeInclusive =
      lower.includes("inclusive") || lower.includes("include fee");
    return {
      kind: "tool",
      name: "prepareStablecoinTransfer",
      args: {
        amount,
        ...(rawToken && ["USDC", "USDT", "TUSDC", "TUSDT"].includes(rawToken)
          ? { tokenSymbol: rawToken }
          : {}),
        recipient,
        feeInclusive,
      },
    };
  }

  // Inbound self-funding: "fund my wallet with 50 usdc from base", "deposit 25 usdc from ethereum", "bridge 50 usdc from base to electroneum"
  const selfFundMatch = trimmed.match(
    /(?:fund(?:\s+my\s+wallet(?:\s+with)?)?|deposit|bridge)\s+\$?(\d+(?:\.\d{1,6})?)\s*([a-zA-Z]{3,6})?\s+from\s+(ethereum|base|avalanche)(?:\s+to\s+electroneum)?/i
  );
  if (selfFundMatch) {
    const rawToken = selfFundMatch[2]?.toUpperCase();
    return {
      kind: "tool",
      name: "createPaymentLink",
      args: {
        amount: selfFundMatch[1],
        tokenSymbol:
          rawToken && ["USDC", "USDT", "TUSDC", "TUSDT"].includes(rawToken)
            ? rawToken
            : "USDC",
        sourceChain: selfFundMatch[3].toLowerCase(),
        purpose: "fund",
      },
    };
  }

  // Shareable cross-chain payment link: "request 25 usdc from base", "create payment link for 50 usdc from ethereum"
  const paymentLinkMatch = trimmed.match(
    /(?:create\s+(?:a\s+)?payment\s+link\s+(?:for\s+)?|payment\s+link\s+(?:for\s+)?|request\s+)\$?(\d+(?:\.\d{1,6})?)\s*([a-zA-Z]{3,6})?\s+from\s+(ethereum|base|avalanche)(?:\s+(?:for|note|memo)\s+(.{1,80}))?/i
  );
  if (paymentLinkMatch) {
    const rawToken = paymentLinkMatch[2]?.toUpperCase();
    const memo = paymentLinkMatch[4]?.replace(/[.,!?]+$/, "").trim();
    return {
      kind: "tool",
      name: "createPaymentLink",
      args: {
        amount: paymentLinkMatch[1],
        tokenSymbol:
          rawToken && ["USDC", "USDT", "TUSDC", "TUSDT"].includes(rawToken)
            ? rawToken
            : "USDC",
        sourceChain: paymentLinkMatch[3].toLowerCase(),
        ...(memo ? { memo } : {}),
      },
    };
  }

  if (
    lower.includes("receive") ||
    lower.includes("my address") ||
    lower.includes("wallet address") ||
    lower.includes("my handle") ||
    lower.includes("qr") ||
    lower.includes("deposit")
  ) {
    return { kind: "tool", name: "getReceiveInfo", args: {} };
  }

  if (
    lower.includes("balance") ||
    lower.includes("how much") ||
    lower.includes("what do i have") ||
    lower.includes("check my funds") ||
    lower.includes("portfolio") ||
    lower.includes("wallet")
  ) {
    return { kind: "tool", name: "getBalances", args: {} };
  }

  if (
    lower.includes("history") ||
    lower.includes("recent") ||
    lower.includes("transactions") ||
    lower.includes("activity")
  ) {
    return { kind: "tool", name: "getTransactionHistory", args: { limit: 5 } };
  }

  const bridgeToRecipientOnChainMatch = trimmed.match(
    /bridge\s+\$?(\d+(?:\.\d{1,6})?)\s*([a-zA-Z]{3,6})?\s+to\s+(.+?)\s+on\s+(ethereum|base|avalanche)\b/i
  );
  if (bridgeToRecipientOnChainMatch) {
    const rawToken = bridgeToRecipientOnChainMatch[2]?.toUpperCase();
    return {
      kind: "tool",
      name: "prepareHyperlaneBridge",
      args: {
        amount: bridgeToRecipientOnChainMatch[1],
        tokenSymbol:
          rawToken && ["USDC", "USDT", "TUSDC", "TUSDT"].includes(rawToken)
            ? rawToken
            : "USDC",
        recipientAddress: bridgeToRecipientOnChainMatch[3]
          .replace(/[.,!?]+$/, "")
          .trim(),
        destinationChain: bridgeToRecipientOnChainMatch[4].toLowerCase(),
      },
    };
  }

  const bridgeMatch = trimmed.match(
    /bridge\s+\$?(\d+(?:\.\d{1,6})?)\s*([a-zA-Z]{3,6})?\s+(?:to\s+)?(ethereum|base|avalanche)(?:\s+(0x[a-fA-F0-9]{40}|@[a-zA-Z0-9._-]+))?/i
  );
  if (bridgeMatch) {
    const rawToken = bridgeMatch[2]?.toUpperCase();
    return {
      kind: "tool",
      name: "prepareHyperlaneBridge",
      args: {
        amount: bridgeMatch[1],
        tokenSymbol:
          rawToken && ["USDC", "USDT", "TUSDC", "TUSDT"].includes(rawToken)
            ? rawToken
            : "USDC",
        destinationChain: bridgeMatch[3].toLowerCase(),
        ...(bridgeMatch[4] ? { recipientAddress: bridgeMatch[4] } : {}),
      },
    };
  }
  if (lower.includes("bridge")) {
    return { kind: "list_bridge_routes" };
  }

  if (
    lower.includes("impact") ||
    lower.includes("donate") ||
    lower.includes("donation") ||
    lower.includes("public goods") ||
    lower.includes("giving") ||
    lower.includes("charity") ||
    lower.includes("2.5%") ||
    lower.includes("goal") ||
    lower.includes("save")
  ) {
    return { kind: "tool", name: "calculateAnnualGiving", args: {} };
  }

  if (
    lower.includes("mini") ||
    lower.includes("app") ||
    lower.includes("airtime") ||
    lower.includes("invoice")
  ) {
    return { kind: "tool", name: "searchMiniApps", args: { query: "" } };
  }

  if (
    lower.includes("fee") ||
    lower.includes("gas") ||
    lower.includes("cost")
  ) {
    return {
      kind: "reply",
      reply:
        "Network gas is always $0.00 (covered by Ascent). Stablecoin transfers carry a flat 10% Service Fee capped at $1.50 — you can switch between Fee on Top and Fee Inclusive before confirming.",
    };
  }

  if (/\b(?:send|pay|transfer)\b/.test(lower)) {
    return {
      kind: "reply",
      reply:
        "Sure! Who would you like to pay (@handle, email, or wallet address) and how much? For example: \"Send 5 USDC to @alex\".",
    };
  }

  return {
    kind: "reply",
    reply:
      "I can help check your balance, draft a zero-gas transfer (e.g. \"Send 5 tUSDC to @alex\"), view recent activity, quote a Hyperlane bridge, or calculate a 2.5% on-chain impact contribution.",
  };
}
