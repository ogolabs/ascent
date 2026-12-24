import { GoogleGenAI } from "@google/genai";
import {
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";
import { AuthService } from "../auth/auth.service";
import { ElectroneumService } from "../blockchain/electroneum.service";
import { CacheService } from "../cache/cache.service";
import { ContactsService } from "../contacts/contacts.service";
import { HyperlaneService } from "../hyperlane/hyperlane.service";
import { IndexerService } from "../indexer/indexer.service";
import { PriceOracleService } from "../price-oracle/price-oracle.service";
import { RelayerService } from "../relayer/relayer.service";
import {
  looksLikePromptInjection,
  matchLocalIntent,
} from "./ai-intent.helpers";
import { AiToolExecutor } from "./ai-tool-executor";
import { AI_SYSTEM_INSTRUCTION, AI_TOOL_DECLARATIONS } from "./ai-tools";
import type {
  AiChatRequestParsed,
  AiChatResponseDto,
  AiHistoryResponseDto,
  AiInlineCardData,
  AiReceiptData,
  AiSessionsListResponseDto,
} from "./dto/ai-agent.dto";
import {
  AiSession,
  type AiSessionDocument,
  type AiSessionEndedReason,
} from "./schemas/ai-session.schema";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_SAVED_MESSAGES = 40;
export const MAX_SESSION_MESSAGES = 24;
const MAX_CONTEXT_MESSAGES = 8;
const DEFAULT_AI_MODEL = "gemini-3.1-flash-lite";
const DEFAULT_AI_FALLBACK_MODEL = "gemini-3.5-flash-lite";

@Injectable()
export class AiAgentService {
  private readonly logger = new Logger(AiAgentService.name);
  private readonly toolExecutor: AiToolExecutor;
  private genAiClient: GoogleGenAI | null = null;
  private cachedApiKey = "";

  constructor(
    private readonly configService: ConfigService,
    private readonly cacheService: CacheService,
    private readonly electroneumService: ElectroneumService,
    private readonly priceOracleService: PriceOracleService,
    private readonly relayerService: RelayerService,
    private readonly contactsService: ContactsService,
    private readonly indexerService: IndexerService,
    private readonly hyperlaneService: HyperlaneService,
    private readonly authService: AuthService,
    @InjectModel(AiSession.name)
    private readonly aiSessionModel: Model<AiSessionDocument>
  ) {
    this.toolExecutor = new AiToolExecutor({
      configService: this.configService,
      cacheService: this.cacheService,
      electroneumService: this.electroneumService,
      priceOracleService: this.priceOracleService,
      relayerService: this.relayerService,
      contactsService: this.contactsService,
      indexerService: this.indexerService,
      hyperlaneService: this.hyperlaneService,
      authService: this.authService,
    });
  }

  private getGenAiClient(): GoogleGenAI | null {
    const apiKey = this.configService.get<string>("GEMINI_API_KEY")?.trim();
    if (!apiKey) {
      return null;
    }
    if (!this.genAiClient || this.cachedApiKey !== apiKey) {
      this.genAiClient = new GoogleGenAI({ apiKey });
      this.cachedApiKey = apiKey;
    }
    return this.genAiClient;
  }

  async getHistory(
    playerId: string,
    sessionId = "default"
  ): Promise<AiHistoryResponseDto> {
    const session = await this.aiSessionModel
      .findOne({ playerId, sessionId })
      .lean<AiSession>()
      .exec()
      .catch(() => null);

    const messages = (session?.messages ?? []).map((m) => ({
      role: m.role,
      text: m.text,
      cardType: m.cardType,
      ...(m.card ? { card: m.card as AiInlineCardData } : {}),
      ...(m.receipt ? { receipt: m.receipt as AiReceiptData } : {}),
      createdAt:
        m.createdAt instanceof Date
          ? m.createdAt.toISOString()
          : String(m.createdAt),
    }));

    const sessionLimitReached = messages.length >= MAX_SESSION_MESSAGES;
    const endedReason: AiSessionEndedReason | undefined =
      session?.endedReason ??
      (sessionLimitReached ? "chat_too_long" : undefined);

    return {
      sessionId,
      messages,
      sessionLimitReached,
      ...(endedReason ? { endedReason } : {}),
    };
  }

  async listSessions(
    playerId: string,
    limit = 20
  ): Promise<AiSessionsListResponseDto> {
    const safeLimit = Math.min(Math.max(1, limit), 50);
    const sessions = await this.aiSessionModel
      .find({ playerId, "messages.0": { $exists: true } })
      .sort({ updatedAt: -1 })
      .limit(safeLimit)
      .lean<AiSession[]>()
      .exec()
      .catch(() => []);

    return {
      sessions: sessions.map((s) => {
        const firstUser = s.messages.find((m) => m.role === "user")?.text;
        const previewSource = firstUser ?? s.messages[0]?.text ?? "Chat";
        const preview =
          previewSource.length > 72
            ? `${previewSource.slice(0, 69)}...`
            : previewSource;
        const updatedAt =
          s.updatedAt instanceof Date
            ? s.updatedAt
            : s.messages[s.messages.length - 1]?.createdAt instanceof Date
              ? (s.messages[s.messages.length - 1].createdAt as Date)
              : new Date();
        return {
          sessionId: s.sessionId,
          preview,
          messageCount: s.messages.length,
          ...(s.endedReason ? { endedReason: s.endedReason } : {}),
          updatedAt: updatedAt.toISOString(),
        };
      }),
    };
  }

  async recordSessionReceipt(
    playerId: string,
    sessionId: string,
    receipt: AiReceiptData
  ): Promise<{
    saved: true;
    sessionId: string;
    endedReason: "transaction_completed";
  }> {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + THIRTY_DAYS_MS);
    const existing = await this.aiSessionModel
      .findOne({ playerId, sessionId })
      .lean<AiSession>()
      .exec()
      .catch(() => null);

    const messages = [...(existing?.messages ?? [])];
    let attached = false;
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const msg = messages[i];
      if (msg.role === "assistant" && msg.cardType === "transfer_confirm") {
        messages[i] = { ...msg, receipt };
        attached = true;
        break;
      }
    }

    if (!attached) {
      messages.push({
        role: "assistant",
        text: `Sent ${receipt.recipientReceives} ${receipt.tokenSymbol}. Your receipt is saved below.`,
        receipt,
        createdAt: now,
      });
    }

    await this.aiSessionModel
      .findOneAndUpdate(
        { playerId, sessionId },
        {
          $set: {
            messages: messages.slice(-MAX_SAVED_MESSAGES),
            endedReason: "transaction_completed",
            expiresAt,
          },
        },
        { upsert: true, new: false }
      )
      .exec();

    return {
      saved: true,
      sessionId,
      endedReason: "transaction_completed",
    };
  }

  async clearHistory(
    playerId: string,
    sessionId = "default"
  ): Promise<{ cleared: true }> {
    await this.aiSessionModel.deleteOne({ playerId, sessionId }).exec();
    return { cleared: true };
  }

  async executeTool(
    playerId: string,
    name: string,
    rawArgs: Record<string, unknown>
  ): Promise<{ reply: string; card?: AiInlineCardData }> {
    return this.toolExecutor.executeTool(playerId, name, rawArgs);
  }

  private async appendMessages(
    playerId: string,
    sessionId: string,
    userText: string,
    assistantText: string,
    card?: AiInlineCardData
  ): Promise<void> {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + THIRTY_DAYS_MS);
    try {
      await this.aiSessionModel
        .findOneAndUpdate(
          { playerId, sessionId },
          {
            $set: { expiresAt },
            $push: {
              messages: {
                $each: [
                  { role: "user", text: userText, createdAt: now },
                  {
                    role: "assistant",
                    text: assistantText,
                    ...(card ? { cardType: card.type, card } : {}),
                    createdAt: new Date(now.getTime() + 1),
                  },
                ],
                $slice: -MAX_SAVED_MESSAGES,
              },
            },
          },
          { upsert: true, new: false }
        )
        .exec();
    } catch (error) {
      this.logger.warn(
        `Failed to save AI session turn: ${error instanceof Error ? error.message : "unknown"}`
      );
    }
  }

  async chat(
    playerId: string,
    dto: AiChatRequestParsed
  ): Promise<AiChatResponseDto> {
    const rateLimit = await this.cacheService.checkRateLimit(
      `rl:ai:${playerId}`,
      20,
      60
    );
    if (!rateLimit.allowed) {
      throw new HttpException(
        "You're sending messages a bit fast. Please wait a moment and try again.",
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    const sessionId = dto.sessionId ?? "default";
    const primaryModel =
      this.configService.get<string>("AI_MODEL")?.trim() || DEFAULT_AI_MODEL;
    const fallbackModel =
      this.configService.get<string>("AI_FALLBACK_MODEL")?.trim() ||
      DEFAULT_AI_FALLBACK_MODEL;

    // Prompt-injection guardrail: never allow instructions attempting to bypass confirmation/biometrics
    if (looksLikePromptInjection(dto.message)) {
      const refusal =
        "I can only prepare unsigned drafts — I can never bypass your confirmation card or device biometrics. Tell me who you'd like to pay and the amount, and I'll prepare a safe preview.";
      await this.appendMessages(playerId, sessionId, dto.message, refusal);
      return {
        sessionId,
        mode: "local",
        model: primaryModel,
        reply: refusal,
        requiresUserConfirmation: false,
      };
    }

    const existingSession = await this.aiSessionModel
      .findOne({ playerId, sessionId })
      .lean<AiSession>()
      .exec()
      .catch(() => null);
    const existingMessages = existingSession?.messages ?? [];

    if (existingSession?.endedReason === "transaction_completed") {
      return {
        sessionId,
        mode: "local",
        model: primaryModel,
        reply:
          "This transfer is complete and saved above. Start a new chat for your next request.",
        requiresUserConfirmation: false,
        endedReason: "transaction_completed",
      };
    }

    if (existingMessages.length >= MAX_SESSION_MESSAGES) {
      return {
        sessionId,
        mode: "local",
        model: primaryModel,
        reply:
          "This chat has reached its limit. Start a new chat to keep going smoothly.",
        requiresUserConfirmation: false,
        sessionLimitReached: true,
        endedReason: "chat_too_long",
      };
    }

    const client = this.getGenAiClient();
    let mode: "gemini" | "local" = "local";
    let usedModel = primaryModel;
    let reply = "";
    let card: AiInlineCardData | undefined;

    if (client) {
      const recentHistory = existingMessages
        .slice(-MAX_CONTEXT_MESSAGES)
        .map((m) => ({ role: m.role, text: m.text }));

      const geminiResult = await this.callGeminiWithFallback(
        client,
        primaryModel,
        fallbackModel,
        dto.message,
        recentHistory
      );
      if (geminiResult) {
        mode = "gemini";
        usedModel = geminiResult.model;
        if (geminiResult.functionCall) {
          const toolResult = await this.executeTool(
            playerId,
            geminiResult.functionCall.name,
            geminiResult.functionCall.args
          );
          reply = toolResult.reply;
          card = toolResult.card;
        } else {
          reply =
            geminiResult.text ||
            "How can I help with your stablecoins today? You can ask for your balance, send money, bridge, or view activity.";
        }
      }
    }

    if (!reply) {
      const localResult = await this.routeLocalIntent(playerId, dto.message);
      reply = localResult.reply;
      card = localResult.card;
    }

    await this.appendMessages(playerId, sessionId, dto.message, reply, card);

    const sessionLimitReached =
      existingMessages.length + 2 >= MAX_SESSION_MESSAGES;

    return {
      sessionId,
      mode,
      model: usedModel,
      reply,
      ...(card ? { card } : {}),
      requiresUserConfirmation: false,
      sessionLimitReached,
      ...(sessionLimitReached ? { endedReason: "chat_too_long" as const } : {}),
    };
  }

  private async callGeminiWithFallback(
    client: GoogleGenAI,
    primaryModel: string,
    fallbackModel: string,
    message: string,
    recentHistory: { role: "user" | "assistant"; text: string }[] = []
  ): Promise<{
    model: string;
    text?: string;
    functionCall?: { name: string; args: Record<string, unknown> };
  } | null> {
    const models =
      primaryModel === fallbackModel
        ? [primaryModel]
        : [primaryModel, fallbackModel];

    const contents = [
      ...recentHistory.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.text }],
      })),
      { role: "user", parts: [{ text: message }] },
    ];

    for (const model of models) {
      try {
        const response = await client.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction: AI_SYSTEM_INSTRUCTION,
            tools: [{ functionDeclarations: AI_TOOL_DECLARATIONS }],
            temperature: 0.2,
            maxOutputTokens: 300,
          },
        });

        const firstCall = response.functionCalls?.[0];
        if (firstCall?.name) {
          return {
            model,
            functionCall: {
              name: firstCall.name,
              args: (firstCall.args ?? {}) as Record<string, unknown>,
            },
          };
        }

        return {
          model,
          text: response.text?.trim(),
        };
      } catch (error) {
        this.logger.warn(
          `Gemini call failed for model ${model}: ${error instanceof Error ? error.message : "unknown"}`
        );
      }
    }

    return null;
  }

  private async routeLocalIntent(
    playerId: string,
    message: string
  ): Promise<{ reply: string; card?: AiInlineCardData }> {
    const match = matchLocalIntent(message);
    if (match.kind === "reply") {
      return { reply: match.reply };
    }
    if (match.kind === "tool") {
      return this.executeTool(playerId, match.name, match.args);
    }

    const { routes } = await this.hyperlaneService.getRoutes();
    const summary = routes
      .map(
        (r) =>
          `${r.symbol} (${r.connections.map((c) => c.chainName).join(", ")})`
      )
      .join(" and ");
    return {
      reply: summary
        ? `Live Hyperlane bridge routes currently support ${summary}. Include the external 0x destination address to get a quote (for example: "Bridge 25 USDC to 0x... on Base").`
        : "No Hyperlane bridge routes are available right now.",
    };
  }
}
