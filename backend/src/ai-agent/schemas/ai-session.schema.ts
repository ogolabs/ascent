import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Schema as MongooseSchema } from "mongoose";

export type AiSessionDocument = HydratedDocument<AiSession>;

export type AiSessionEndedReason = "transaction_completed" | "chat_too_long";

export interface AiChatMessageRecord {
  role: "user" | "assistant";
  text: string;
  cardType?: string;
  card?: Record<string, unknown>;
  receipt?: Record<string, unknown>;
  createdAt: Date;
}

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

@Schema({ collection: "aiSessions", timestamps: true })
export class AiSession {
  @Prop({ required: true, index: true })
  playerId: string;

  @Prop({ required: true, trim: true })
  sessionId: string;

  @Prop({
    type: [
      {
        role: { type: String, enum: ["user", "assistant"], required: true },
        text: { type: String, required: true },
        cardType: { type: String, required: false },
        card: { type: MongooseSchema.Types.Mixed, required: false },
        receipt: { type: MongooseSchema.Types.Mixed, required: false },
        createdAt: { type: Date, required: true },
      },
    ],
    default: [],
  })
  messages: AiChatMessageRecord[];

  @Prop({
    type: String,
    enum: ["transaction_completed", "chat_too_long"],
    required: false,
  })
  endedReason?: AiSessionEndedReason;

  @Prop({
    type: Date,
    required: true,
    default: () => new Date(Date.now() + THIRTY_DAYS_MS),
  })
  expiresAt: Date;

  createdAt?: Date;
  updatedAt?: Date;
}

export const AiSessionSchema = SchemaFactory.createForClass(AiSession);
AiSessionSchema.index({ playerId: 1, sessionId: 1 }, { unique: true });
AiSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
