import { describe, expect, it } from "@jest/globals";
import {
  HYPERLANE_USDC_MAINNET,
  HYPERLANE_USDT_MAINNET,
  MAINNET_TOKENS,
  getTokensForNetwork,
} from "../tokens";
import { addTokenPrices, getApiSymbol } from "../../utils/tokenBalanceUtils";

describe("Hyperlane token registry", () => {
  it("lists verified Hyperlane USDC/USDT and marks legacy wrapped tokens", () => {
    const usdc = MAINNET_TOKENS.find((t) => t.symbol === "USDC");
    const usdt = MAINNET_TOKENS.find((t) => t.symbol === "USDT");
    const eUsdc = MAINNET_TOKENS.find((t) => t.symbol === "eUSDC");
    const eUsdt = MAINNET_TOKENS.find((t) => t.symbol === "eUSDT");

    expect(usdc?.address).toBe(HYPERLANE_USDC_MAINNET);
    expect(usdc?.isHyperlane).toBe(true);
    expect(usdc?.hyperlaneDomains).toEqual(["ethereum", "base", "avalanche"]);

    expect(usdt?.address).toBe(HYPERLANE_USDT_MAINNET);
    expect(usdt?.isHyperlane).toBe(true);

    expect(eUsdc?.isLegacy).toBe(true);
    expect(eUsdt?.isLegacy).toBe(true);
  });

  it("switches cleanly between mainnet and testnet tokens without exposing ETN", () => {
    expect(getTokensForNetwork("mainnet").map((t) => t.symbol)).toEqual([
      "USDC",
      "USDT",
      "eUSDC",
      "eUSDT",
    ]);

    expect(
      getTokensForNetwork("testnet", {
        usdcAddress: "0x1111111111111111111111111111111111111111",
      }).map((t) => t.symbol)
    ).toEqual(["tUSDC"]);
  });

  it("maps wrapped/testnet symbols and computes USD values via PriceOracleResponse", () => {
    expect(getApiSymbol("eUSDC")).toBe("USDC");
    expect(getApiSymbol("tUSDT")).toBe("USDT");
    expect(getApiSymbol("ETN")).toBe("ETN");

    const priced = addTokenPrices(
      [
        {
          symbol: "tUSDC",
          name: "Test USD Coin",
          decimals: 6,
          icon: null,
          balance: "12.5",
          value: "",
        },
      ],
      {
        prices: { ETN: 0.002, USDC: 1, USDT: 1 },
        updatedAt: "2026-12-24T09:00:00.000Z",
        source: "cache",
      }
    );

    expect(priced[0].usdAmount).toBe(12.5);
    expect(priced[0].value).toBe("$12.50");
  });
});
