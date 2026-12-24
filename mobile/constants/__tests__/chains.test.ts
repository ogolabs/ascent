import { describe, expect, it } from "@jest/globals";
import {
  electroneumMainnet,
  electroneumTestnet,
  getActiveChain,
  getActiveNetwork,
  getSupportedChains,
} from "../chains";

describe("Electroneum chain configuration", () => {
  it("defines Electroneum mainnet (52014) and testnet (5201420)", () => {
    expect(electroneumMainnet.id).toBe(52014);
    expect(electroneumMainnet.nativeCurrency.symbol).toBe("ETN");
    expect(electroneumMainnet.nativeCurrency.decimals).toBe(18);

    expect(electroneumTestnet.id).toBe(5201420);
    expect(electroneumTestnet.testnet).toBe(true);
    expect(electroneumTestnet.nativeCurrency.symbol).toBe("ETN");
  });

  it("defaults to testnet when EXPO_PUBLIC_NETWORK is unset or unknown", () => {
    expect(getActiveNetwork(undefined)).toBe("testnet");
    expect(getActiveNetwork("staging")).toBe("testnet");
    expect(getActiveChain(undefined).id).toBe(5201420);
  });

  it("orders active chain first in getSupportedChains", () => {
    expect(getSupportedChains("mainnet").map((c) => c.id)).toEqual([
      52014, 5201420,
    ]);
    expect(getSupportedChains("testnet").map((c) => c.id)).toEqual([
      5201420, 52014,
    ]);
  });
});
