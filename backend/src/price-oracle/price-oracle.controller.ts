import { Controller, Get } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiProperty, ApiTags } from "@nestjs/swagger";
import { PriceOracleService } from "./price-oracle.service";

export class PriceOracleResponseDto {
  @ApiProperty({ example: { ETN: 0.0025, USDC: 1, USDT: 1 } })
  prices: Record<string, number>;

  @ApiProperty({ example: "2026-12-24T09:00:00.000Z" })
  updatedAt: string;

  @ApiProperty({ enum: ["cache", "coingecko", "fallback"], example: "cache" })
  source: "cache" | "coingecko" | "fallback";
}

@ApiTags("Price Oracle")
@Controller("prices")
export class PriceOracleController {
  constructor(private readonly priceOracleService: PriceOracleService) {}

  @Get()
  @ApiOperation({
    summary: "Get cached USD prices for ETN, USDC, and USDT",
    description:
      "Server-side proxy backed by Upstash Redis (60s TTL, in-memory fallback in local dev). Replaces client-side CoinMarketCap API keys.",
  })
  @ApiOkResponse({ type: PriceOracleResponseDto })
  async getPrices(): Promise<PriceOracleResponseDto> {
    return this.priceOracleService.getPrices();
  }
}
