import {
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiSecurity,
  ApiTags,
} from "@nestjs/swagger";
import {
  OpenfortAuthGuard,
  type AuthenticatedRequest,
} from "../auth/guards/openfort-auth.guard";
import { IndexerService } from "./indexer.service";

@ApiTags("Indexer")
@Controller()
export class IndexerController {
  constructor(
    private readonly indexerService: IndexerService,
    private readonly configService: ConfigService
  ) {}

  @Get("transactions")
  @ApiBearerAuth("openfort-bearer")
  @UseGuards(OpenfortAuthGuard)
  @ApiOperation({
    summary: "Get confirmed token and gas sponsorship history for the current user",
  })
  @ApiOkResponse({ description: "Paginated transaction history from MongoDB." })
  async getTransactions(
    @Req() req: AuthenticatedRequest,
    @Query("limit") limit?: string,
    @Query("offset") offset?: string
  ) {
    if (!req.openfortUser) {
      throw new UnauthorizedException("User session not verified.");
    }
    return this.indexerService.getUserTransactions(
      req.openfortUser.playerId,
      limit ? Number(limit) : 25,
      offset ? Number(offset) : 0
    );
  }

  @Post("indexer/tick")
  @HttpCode(HttpStatus.OK)
  @ApiSecurity("indexer-secret")
  @ApiHeader({
    name: "x-indexer-secret",
    description: "Shared secret used by Google Cloud Scheduler",
    required: true,
  })
  @ApiOperation({
    summary: "Trigger an idempotent block indexing tick (Cloud Scheduler)",
    description:
      "Designed for Google Cloud Scheduler (free tier) so Cloud Run scales to zero at Stage 1.",
  })
  @ApiOkResponse({ description: "Block range scanned and count of indexed events." })
  async triggerTick(
    @Headers("x-indexer-secret") secret: string | undefined,
    @Query("fromBlock") fromBlock?: string,
    @Query("toBlock") toBlock?: string
  ) {
    const expectedSecret = this.configService
      .get<string>("INDEXER_SECRET")
      ?.trim();
    if (!expectedSecret || secret !== expectedSecret) {
      throw new UnauthorizedException("Invalid indexer secret.");
    }
    return this.indexerService.runTick(
      fromBlock !== undefined ? Number(fromBlock) : undefined,
      toBlock !== undefined ? Number(toBlock) : undefined
    );
  }
}
