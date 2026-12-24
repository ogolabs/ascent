import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import {
  OpenfortAuthGuard,
  type AuthenticatedRequest,
} from "../auth/guards/openfort-auth.guard";
import { ContactsService } from "./contacts.service";
import {
  RecentContactsResponseDto,
  ReserveHandleRequestDto,
  ReserveHandleResponseDto,
  ResolveContactResponseDto,
  reserveHandleZodSchema,
} from "./dto/contacts.dto";

@ApiTags("Contacts")
@ApiBearerAuth("openfort-bearer")
@UseGuards(OpenfortAuthGuard)
@Controller()
export class ContactsController {
  constructor(private readonly contactsService: ContactsService) {}

  @Post("users/handle")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Reserve or update the authenticated user's unique @handle",
  })
  @ApiOkResponse({ type: ReserveHandleResponseDto })
  @ApiBadRequestResponse({ description: "Invalid or reserved @handle." })
  @ApiConflictResponse({ description: "Handle is already claimed." })
  async reserveHandle(
    @Req() req: AuthenticatedRequest,
    @Body() body: ReserveHandleRequestDto
  ): Promise<ReserveHandleResponseDto> {
    if (!req.openfortUser) {
      throw new UnauthorizedException("User session not verified.");
    }

    const parsed = reserveHandleZodSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(
        parsed.error.issues.map((i) => i.message).join(", ")
      );
    }

    return this.contactsService.reserveHandle(
      req.openfortUser.playerId,
      parsed.data.handle
    );
  }

  @Get("contacts/resolve")
  @ApiOperation({
    summary: "Resolve an @handle, exact email, or EVM address to a recipient wallet",
  })
  @ApiOkResponse({ type: ResolveContactResponseDto })
  async resolveContact(
    @Query("query") query: string | undefined
  ): Promise<ResolveContactResponseDto> {
    return this.contactsService.resolveContact(query ?? "");
  }

  @Get("contacts/recent")
  @ApiOperation({
    summary: "Get deduplicated recent outbound stablecoin recipients",
  })
  @ApiOkResponse({ type: RecentContactsResponseDto })
  async getRecentContacts(
    @Req() req: AuthenticatedRequest,
    @Query("limit") limit?: string
  ): Promise<RecentContactsResponseDto> {
    if (!req.openfortUser) {
      throw new UnauthorizedException("User session not verified.");
    }
    return this.contactsService.getRecentRecipients(
      req.openfortUser.playerId,
      limit ? Number(limit) : 10
    );
  }
}
