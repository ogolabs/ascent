import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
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
  CreatePaymentIntentRequestDto,
  IcaCallPreviewRequestDto,
  QuoteBridgeRequestDto,
  RecordPaymentIntentSubmissionDto,
  createPaymentIntentZodSchema,
  icaCallPreviewZodSchema,
  quoteBridgeZodSchema,
  recordPaymentIntentSubmissionZodSchema,
} from "./dto/hyperlane.dto";
import { HyperlaneService } from "./hyperlane.service";

@ApiTags("Hyperlane")
@Controller("hyperlane")
export class HyperlaneController {
  constructor(private readonly hyperlaneService: HyperlaneService) {}

  @Get("routes")
  @ApiOperation({
    summary: "List verified and registered Hyperlane Warp Routes on Electroneum",
  })
  @ApiOkResponse({ description: "Core contracts and active Warp Routes." })
  async getRoutes() {
    return this.hyperlaneService.getRoutes();
  }

  @Post("quote-bridge")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth("openfort-bearer")
  @UseGuards(OpenfortAuthGuard)
  @ApiOperation({
    summary: "Quote a Hyperlane cross-chain bridge transfer and build calldata",
  })
  @ApiOkResponse({
    description: "Interchain gas quote and unsigned transferRemote transaction(s).",
  })
  async quoteBridge(@Body() body: QuoteBridgeRequestDto) {
    const parsed = quoteBridgeZodSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(
        parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(", ")
      );
    }
    return this.hyperlaneService.quoteBridge(parsed.data);
  }

  @Get("status/:messageId")
  @ApiOperation({
    summary: "Check Hyperlane message delivery status on Electroneum Mailbox",
  })
  @ApiOkResponse({ description: "Delivery status and Hyperlane Explorer link." })
  async getStatus(@Param("messageId") messageId: string) {
    return this.hyperlaneService.getMessageStatus(messageId);
  }

  @Post("payment-intent")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth("openfort-bearer")
  @UseGuards(OpenfortAuthGuard)
  @ApiOperation({
    summary: "Create a shareable cross-chain payment link intent",
  })
  @ApiOkResponse({
    description: "Payment intent with prebuilt inbound Hyperlane bridge payload.",
  })
  async createPaymentIntent(
    @Req() req: AuthenticatedRequest,
    @Body() body: CreatePaymentIntentRequestDto
  ) {
    if (!req.openfortUser) {
      throw new UnauthorizedException("User session not verified.");
    }
    const parsed = createPaymentIntentZodSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(
        parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(", ")
      );
    }
    return this.hyperlaneService.createPaymentIntent(
      req.openfortUser.playerId,
      parsed.data
    );
  }

  @Get("payment-intent/:intentCode")
  @ApiOperation({
    summary: "Retrieve a cross-chain payment link intent for external payers",
  })
  @ApiOkResponse({ description: "Payment intent and prebuilt bridge route." })
  async getPaymentIntent(@Param("intentCode") intentCode: string) {
    return this.hyperlaneService.getPaymentIntent(intentCode);
  }

  @Post("payment-intent/:intentCode/submitted")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Record Hyperlane messageId after an external payer dispatches transferRemote",
  })
  @ApiOkResponse({ description: "Updated payment intent submission state." })
  async recordPaymentIntentSubmission(
    @Param("intentCode") intentCode: string,
    @Body() body: RecordPaymentIntentSubmissionDto
  ) {
    const parsed = recordPaymentIntentSubmissionZodSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(
        parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(", ")
      );
    }
    return this.hyperlaneService.recordPaymentIntentSubmission(
      intentCode,
      parsed.data
    );
  }

  @Get("ica-address")
  @ApiBearerAuth("openfort-bearer")
  @UseGuards(OpenfortAuthGuard)
  @ApiOperation({
    summary:
      "Resolve deterministic remote Interchain Account V3 address for cross-chain Mini-Apps",
  })
  @ApiOkResponse({ description: "Resolved remote ICA address metadata." })
  async getIcaAddress(
    @Query("destinationDomain") destinationDomain: string,
    @Query("ownerAddress") ownerAddress: string
  ) {
    return this.hyperlaneService.getInterchainAccountAddress(
      Number(destinationDomain),
      ownerAddress
    );
  }

  @Post("ica-call-preview")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth("openfort-bearer")
  @UseGuards(OpenfortAuthGuard)
  @ApiOperation({
    summary:
      "Preview an Interchain Account V3 remote call payload for cross-chain Mini-Apps",
  })
  @ApiOkResponse({ description: "Unsigned callRemote transaction preview." })
  async previewIcaCall(@Body() body: IcaCallPreviewRequestDto) {
    const parsed = icaCallPreviewZodSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(
        parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(", ")
      );
    }
    return this.hyperlaneService.previewIcaCall(parsed.data);
  }
}
