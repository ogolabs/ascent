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
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import {
  OpenfortAuthGuard,
  type AuthenticatedRequest,
} from "../auth/guards/openfort-auth.guard";
import { AiAgentService } from "./ai-agent.service";
import {
  AiChatRequestDto,
  AiChatResponseDto,
  AiHistoryResponseDto,
  AiSessionsListResponseDto,
  SaveSessionReceiptRequestDto,
  aiChatRequestZodSchema,
  saveSessionReceiptZodSchema,
} from "./dto/ai-agent.dto";

@ApiTags("AI Agent")
@ApiBearerAuth("openfort-bearer")
@UseGuards(OpenfortAuthGuard)
@Controller("ai")
export class AiAgentController {
  constructor(private readonly aiAgentService: AiAgentService) {}

  @Post("chat")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Send a voice transcript or text prompt to Ascent AI (read + draft only)",
    description:
      "Routes natural-language wallet requests via Gemini (configurable AI_MODEL, defaulting to gemini-3.1-flash-lite with gemini-3.5-flash-lite fallback) or a safe local fallback when GEMINI_API_KEY is unset. Returns plain-English text and optional branded inline card payloads. Never signs or executes transactions.",
  })
  @ApiOkResponse({ type: AiChatResponseDto })
  async chat(
    @Req() req: AuthenticatedRequest,
    @Body() body: AiChatRequestDto
  ): Promise<AiChatResponseDto> {
    if (!req.openfortUser) {
      throw new UnauthorizedException("User session not verified.");
    }
    const parsed = aiChatRequestZodSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(
        parsed.error.issues.map((i) => i.message).join(", ")
      );
    }

    return this.aiAgentService.chat(req.openfortUser.playerId, parsed.data);
  }

  @Get("sessions")
  @ApiOperation({ summary: "List past AI chat sessions for the current user" })
  @ApiOkResponse({ type: AiSessionsListResponseDto })
  async listSessions(
    @Req() req: AuthenticatedRequest,
    @Query("limit") limit?: string
  ): Promise<AiSessionsListResponseDto> {
    if (!req.openfortUser) {
      throw new UnauthorizedException("User session not verified.");
    }
    return this.aiAgentService.listSessions(
      req.openfortUser.playerId,
      limit ? Number(limit) : 20
    );
  }

  @Post("sessions/:sessionId/receipt")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      "Persist a completed transfer receipt on a chat session and close the session",
  })
  async recordSessionReceipt(
    @Req() req: AuthenticatedRequest,
    @Param("sessionId") sessionId: string,
    @Body() body: SaveSessionReceiptRequestDto
  ) {
    if (!req.openfortUser) {
      throw new UnauthorizedException("User session not verified.");
    }
    const cleanSessionId = sessionId.trim();
    if (!cleanSessionId || cleanSessionId.length > 64) {
      throw new BadRequestException("Invalid sessionId.");
    }
    const parsed = saveSessionReceiptZodSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(
        parsed.error.issues.map((i) => i.message).join(", ")
      );
    }
    return this.aiAgentService.recordSessionReceipt(
      req.openfortUser.playerId,
      cleanSessionId,
      parsed.data
    );
  }

  @Get("history")
  @ApiOperation({ summary: "Get recent saved AI conversation turns (30-day TTL)" })
  @ApiOkResponse({ type: AiHistoryResponseDto })
  async getHistory(
    @Req() req: AuthenticatedRequest,
    @Query("sessionId") sessionId?: string
  ): Promise<AiHistoryResponseDto> {
    if (!req.openfortUser) {
      throw new UnauthorizedException("User session not verified.");
    }
    return this.aiAgentService.getHistory(
      req.openfortUser.playerId,
      sessionId?.trim() || "default"
    );
  }

  @Delete("history")
  @ApiOperation({ summary: "Clear saved AI conversation history for a session" })
  async clearHistory(
    @Req() req: AuthenticatedRequest,
    @Query("sessionId") sessionId?: string
  ) {
    if (!req.openfortUser) {
      throw new UnauthorizedException("User session not verified.");
    }
    return this.aiAgentService.clearHistory(
      req.openfortUser.playerId,
      sessionId?.trim() || "default"
    );
  }
}
