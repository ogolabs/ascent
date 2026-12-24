export interface ParsedRecipientQr {
  recipient: string;
  amount?: string;
  isHandle: boolean;
}

const EVM_ADDRESS_REGEX = /^0x[a-fA-F0-9]{40}$/;
const HANDLE_REGEX = /^@[a-zA-Z0-9_]{3,24}$/;

export function parseRecipientQr(raw: string): ParsedRecipientQr | null {
  const value = raw.trim();
  if (!value) {
    return null;
  }

  if (EVM_ADDRESS_REGEX.test(value)) {
    return { recipient: value, isHandle: false };
  }

  if (HANDLE_REGEX.test(value)) {
    return { recipient: value.toLowerCase(), isHandle: true };
  }

  // Ascent deep link: ascent://send?to=0x...&amount=10
  if (value.toLowerCase().startsWith("ascent://")) {
    try {
      const url = new URL(value);
      const to = (url.searchParams.get("to") ?? "").trim();
      const amount = url.searchParams.get("amount")?.trim() || undefined;
      if (EVM_ADDRESS_REGEX.test(to)) {
        return { recipient: to, amount, isHandle: false };
      }
      if (HANDLE_REGEX.test(to)) {
        return { recipient: to.toLowerCase(), amount, isHandle: true };
      }
      return null;
    } catch {
      return null;
    }
  }

  // EIP-681 URI: ethereum:0x...@52014?... or ethereum:0x.../transfer?address=0x...&uint256=...
  if (value.toLowerCase().startsWith("ethereum:")) {
    const body = value.slice("ethereum:".length);
    const [pathPart, queryPart = ""] = body.split("?");
    const withoutPrefix = pathPart.replace(/^pay-/i, "");
    const [targetPart, fnPart] = withoutPrefix.split("/");
    const address = targetPart.split("@")[0].trim();

    const params = new URLSearchParams(queryPart);
    const recipientFromTransfer = params.get("address")?.trim();
    const amount =
      params.get("amount")?.trim() ||
      params.get("uint256")?.trim() ||
      params.get("value")?.trim() ||
      undefined;

    if (
      fnPart?.toLowerCase() === "transfer" &&
      recipientFromTransfer &&
      EVM_ADDRESS_REGEX.test(recipientFromTransfer)
    ) {
      return {
        recipient: recipientFromTransfer,
        amount,
        isHandle: false,
      };
    }

    if (EVM_ADDRESS_REGEX.test(address)) {
      return { recipient: address, amount, isHandle: false };
    }
  }

  return null;
}
