import { Injectable } from "@nestjs/common";
import { CacheService } from "../cache/cache.service";

export interface PriceOracleResult {
  prices: Record<string, number>;
  updatedAt: string;
  source: "cache" | "coingecko" | "fallback";
}

const CACHE_KEY = "ascent:prices:usd:v1";
const CACHE_TTL_SECONDS = 60;

@Injectable()
export class PriceOracleService {
  constructor(private readonly cacheService: CacheService) {}

  async getPrices(): Promise<PriceOracleResult> {
    const cached = await this.cacheService.getJson<PriceOracleResult>(CACHE_KEY);
    if (cached) {
      return { ...cached, source: "cache" };
    }

    try {
      const response = await fetch(
        "https://api.coingecko.com/api/v3/simple/price?ids=electroneum,usd-coin,tether&vs_currencies=usd",
        {
          headers: { Accept: "application/json" },
        }
      );

      if (!response.ok) {
        throw new Error(`CoinGecko responded with ${response.status}`);
      }

      const data = (await response.json()) as {
        electroneum?: { usd?: number };
        "usd-coin"?: { usd?: number };
        tether?: { usd?: number };
      };

      const result: PriceOracleResult = {
        prices: {
          ETN: data.electroneum?.usd ?? 0,
          USDC: data["usd-coin"]?.usd ?? 1,
          USDT: data.tether?.usd ?? 1,
        },
        updatedAt: new Date().toISOString(),
        source: "coingecko",
      };

      await this.cacheService.setJson(CACHE_KEY, result, CACHE_TTL_SECONDS);
      return result;
    } catch {
      return {
        prices: {
          ETN: 0,
          USDC: 1,
          USDT: 1,
        },
        updatedAt: new Date().toISOString(),
        source: "fallback",
      };
    }
  }
}
