import type { CacheService } from "../cache/cache.service";
import { PriceOracleService } from "./price-oracle.service";

describe("PriceOracleService", () => {
  it("returns cached prices without calling upstream fetch", async () => {
    const cacheService = {
      getJson: jest.fn().mockResolvedValue({
        prices: { ETN: 0.003, USDC: 1, USDT: 1 },
        updatedAt: "2026-12-24T09:00:00.000Z",
        source: "coingecko",
      }),
      setJson: jest.fn(),
    } as unknown as CacheService;

    const service = new PriceOracleService(cacheService);
    const result = await service.getPrices();

    expect(result.source).toBe("cache");
    expect(result.prices.ETN).toBe(0.003);
    expect(cacheService.setJson).not.toHaveBeenCalled();
  });

  it("returns safe stablecoin fallback when cache is empty and fetch fails", async () => {
    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockRejectedValue(new Error("offline"));

    try {
      const cacheService = {
        getJson: jest.fn().mockResolvedValue(null),
        setJson: jest.fn(),
      } as unknown as CacheService;

      const service = new PriceOracleService(cacheService);
      const result = await service.getPrices();

      expect(result.source).toBe("fallback");
      expect(result.prices).toEqual({ ETN: 0, USDC: 1, USDT: 1 });
    } finally {
      global.fetch = originalFetch;
    }
  });
});
