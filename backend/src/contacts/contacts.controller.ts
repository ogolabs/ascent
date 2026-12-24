import {
  BadRequestException,
  Body,
  Controller,
  Delete,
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
  SaveContactRequestDto,
  SavedContactDto,
  SavedContactsResponseDto,
  reserveHandleZodSchema,
  saveContactZodSchema,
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

  @Get("contacts")
  @ApiOperation({ summary: "List saved contact nicknames for the current user" })
  @ApiOkResponse({ type: SavedContactsResponseDto })
  async listSavedContacts(
    @Req() req: AuthenticatedRequest
  ): Promise<SavedContactsResponseDto> {
    if (!req.openfortUser) {
      throw new UnauthorizedException("User session not verified.");
    }
    return this.contactsService.listSavedContacts(req.openfortUser.playerId);
  }

  @Post("contacts/save")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Save or update a friendly nickname for a recipient wallet",
  })
  @ApiOkResponse({ type: SavedContactDto })
  async saveContact(
    @Req() req: AuthenticatedRequest,
    @Body() body: SaveContactRequestDto
  ): Promise<SavedContactDto> {
    if (!req.openfortUser) {
      throw new UnauthorizedException("User session not verified.");
    }
    const parsed = saveContactZodSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(
        parsed.error.issues.map((i) => i.message).join(", ")
      );
    }
    return this.contactsService.saveContact(
      req.openfortUser.playerId,
      parsed.data
    );
  }

  @Delete("contacts/:nickname")
  @ApiOperation({ summary: "Delete a saved contact nickname" })
  async deleteSavedContact(
    @Req() req: AuthenticatedRequest,
    @Param("nickname") nickname: string
  ) {
    if (!req.openfortUser) {
      throw new UnauthorizedException("User session not verified.");
    }
    return this.contactsService.deleteSavedContact(
      req.openfortUser.playerId,
      nickname
    );
  }

  @Get("contacts/resolve")
  @ApiOperation({
    summary:
      "Resolve a saved nickname, @handle, exact email, or EVM address to a recipient wallet",
  })
  @ApiOkResponse({ type: ResolveContactResponseDto })
  async resolveContact(
    @Req() req: AuthenticatedRequest,
    @Query("query") query: string | undefined
  ): Promise<ResolveContactResponseDto> {
    return this.contactsService.resolveContact(
      query ?? "",
      req.openfortUser?.playerId
    );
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
