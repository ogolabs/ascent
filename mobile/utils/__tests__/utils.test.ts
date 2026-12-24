import { describe, expect, it } from "@jest/globals";
import { maskEmail, truncateWalletAddress } from "../utils";
import {
  formatAddress,
  formatTokenAmount,
  validateAddress,
} from "../walletUtils";

describe("utils", () => {
  it("masks email addresses", () => {
    expect(maskEmail("alice@example.com")).toBe("alic*****@example.com");
    expect(maskEmail("ab@example.com")).toBe("ab*@example.com");
    expect(maskEmail("")).toBe("Invalid email");
  });

  it("truncates wallet addresses", () => {
    expect(
      truncateWalletAddress("0x1234567890abcdef1234567890abcdef12345678")
    ).toBe("0x1234...5678");
    expect(truncateWalletAddress("")).toBe("");
  });
});

describe("walletUtils", () => {
  const validAddr = "0x1234567890abcdef1234567890abcdef12345678";

  it("formats addresses", () => {
    expect(formatAddress(validAddr)).toBe("0x1234...5678");
  });

  it("validates EVM addresses", () => {
    expect(validateAddress(validAddr)).toBe(true);
    expect(validateAddress("0x123")).toBe(false);
    expect(validateAddress("not-an-address")).toBe(false);
  });

  it("formats token amounts", () => {
    expect(formatTokenAmount("12.3456", 2)).toBe("12.35");
    expect(formatTokenAmount("", 2)).toBe("0.00");
  });
});
