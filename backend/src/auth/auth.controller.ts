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
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { AuthService } from "./auth.service";
import {
  SyncUserRequestDto,
  UserResponseDto,
  syncUserZodSchema,
} from "./dto/auth.dto";
import {
  OpenfortAuthGuard,
  type AuthenticatedRequest,
} from "./guards/openfort-auth.guard";

@ApiTags("Auth")
@ApiBearerAuth("openfort-bearer")
@UseGuards(OpenfortAuthGuard)
@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("sync")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Sync authenticated Openfort user and embedded EOA wallet",
    description:
      "Atomically upserts the authenticated Openfort user in MongoDB Atlas (`users` collection with unique indexes on `openfortPlayerId`, `walletAddress`, sparse `handle`, sparse `googleSub`, and sparse `appleSub`).",
  })
  @ApiOkResponse({
    description: "User profile synced successfully.",
    type: UserResponseDto,
  })
  @ApiBadRequestResponse({
    description: "Invalid wallet address, chainId, or profile fields.",
  })
  @ApiUnauthorizedResponse({
    description: "Missing, invalid, or expired Openfort session token.",
  })
  async syncUser(
    @Req() req: AuthenticatedRequest,
    @Body() body: SyncUserRequestDto
  ): Promise<UserResponseDto> {
    if (!req.openfortUser) {
      throw new UnauthorizedException("User session not verified.");
    }

    const parsed = syncUserZodSchema.safeParse(body);
    if (!parsed.success) {
      const message = parsed.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join(", ");
      throw new BadRequestException(message);
    }

    const user = await this.authService.syncUser(req.openfortUser, parsed.data);
    return { user };
  }

  @Get("me")
  @ApiOperation({
    summary: "Get current authenticated user profile",
  })
  @ApiOkResponse({
    description: "User profile returned successfully.",
    type: UserResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: "Missing, invalid, or expired Openfort session token.",
  })
  @ApiNotFoundResponse({
    description: "User profile has not been synced yet.",
  })
  async getMe(@Req() req: AuthenticatedRequest): Promise<UserResponseDto> {
    if (!req.openfortUser) {
      throw new UnauthorizedException("User session not verified.");
    }

    const user = await this.authService.getProfile(req.openfortUser.playerId);
    return { user };
  }
}
