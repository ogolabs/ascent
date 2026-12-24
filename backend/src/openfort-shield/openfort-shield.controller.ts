import { Controller, HttpCode, HttpStatus, Post, UseGuards } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiInternalServerErrorResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { OpenfortAuthGuard } from "../auth/guards/openfort-auth.guard";
import { OpenfortService } from "../openfort/openfort.service";
import { EncryptionSessionResponseDto } from "./dto/encryption-session.dto";

@ApiTags("Openfort Shield")
@ApiBearerAuth("openfort-bearer")
@UseGuards(OpenfortAuthGuard)
@Controller("openfort-shield")
export class OpenfortShieldController {
  constructor(private readonly openfortService: OpenfortService) {}

  @Post("encryption-session")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Create a single-use Shield encryption session",
    description:
      "Verifies the caller's Openfort IAM Bearer session token and issues a short-lived Shield encryption session for Automatic Recovery. Shield secret keys and encryption shares stay strictly server-side.",
  })
  @ApiOkResponse({
    description: "Shield encryption session created successfully.",
    type: EncryptionSessionResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: "Missing, invalid, or expired Openfort session token.",
  })
  @ApiInternalServerErrorResponse({
    description: "Failed to create Shield encryption session.",
  })
  async createEncryptionSession(): Promise<EncryptionSessionResponseDto> {
    const session = await this.openfortService.createShieldEncryptionSession();
    return { session };
  }
}
