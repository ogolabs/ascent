import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import {
  OpenfortAuthGuard,
  type AuthenticatedRequest,
} from "../auth/guards/openfort-auth.guard";
import {
  BroadcastPairRequestDto,
  SponsorGasRequestDto,
  broadcastPairZodSchema,
  sponsorGasZodSchema,
} from "./dto/relayer.dto";
import { RelayerService } from "./relayer.service";

@ApiTags("Relayer")
@Controller("relayer")
export class RelayerController {
  constructor(private readonly relayerService: RelayerService) {}

  @Get("fee-config")
  @ApiOperation({
    summary: "Get active Service Fee configuration and vault/treasury addresses",
  })
  @ApiOkResponse({
    description: "Default 10% (1000 bps) capped at $1.50 (1500000 base units).",
  })
  async getFeeConfig() {
    return this.relayerService.getFeeConfig();
  }

  @Post("sponsor-gas")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth("openfort-bearer")
  @UseGuards(OpenfortAuthGuard)
  @ApiOperation({
    summary: "Atomically top up missing native ETN gas from AscentGasVault for a transfer intent",
    description:
      "Verifies Openfort session, rate limits, on-chain stablecoin balance, and current ETN balance. Drips ONLY the exact deficit (or skips with status='sufficient' and gasDripWei='0' when the wallet already has enough ETN), enforcing unique intentId idempotency in MongoDB.",
  })
  @ApiOkResponse({ description: "Gas sponsorship status and transaction hash." })
  async sponsorGas(
    @Req() req: AuthenticatedRequest,
    @Body() body: SponsorGasRequestDto
  ) {
    if (!req.openfortUser) {
      throw new UnauthorizedException("User session not verified.");
    }
    const parsed = sponsorGasZodSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(
        parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(", ")
      );
    }

    return this.relayerService.sponsorGas({
      playerId: req.openfortUser.playerId,
      ...parsed.data,
    });
  }

  @Post("broadcast-pair")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth("openfort-bearer")
  @UseGuards(OpenfortAuthGuard)
  @ApiOperation({
    summary:
      "Broadcast signed direct ERC-20 transfer (nonce N) and Service Fee (nonce N+1) back-to-back",
  })
  @ApiOkResponse({ description: "Both broadcasted transaction hashes." })
  async broadcastPair(@Body() body: BroadcastPairRequestDto) {
    const parsed = broadcastPairZodSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(
        parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(", ")
      );
    }
    return this.relayerService.broadcastPair(parsed.data);
  }
}
