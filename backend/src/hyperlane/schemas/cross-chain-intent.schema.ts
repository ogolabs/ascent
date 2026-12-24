import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type CrossChainIntentDocument = HydratedDocument<CrossChainIntent>;

export type CrossChainIntentStatus =
  | "open"
  | "submitted"
  | "delivered"
  | "expired";

@Schema({ collection: "crossChainIntents", timestamps: true })
export class CrossChainIntent {
  @Prop({ required: true, unique: true, index: true })
  intentCode: string;

  @Prop({ required: true, index: true })
  creatorPlayerId: string;

  @Prop({ required: true, lowercase: true, trim: true })
  recipientAddress: string;

  @Prop({ required: true, lowercase: true, trim: true })
  sourceChain: string;

  @Prop({ required: true })
  sourceDomain: number;

  @Prop({ required: true, uppercase: true, trim: true })
  symbol: string;

  @Prop({ required: true })
  amountBaseUnits: string;

  @Prop({ trim: true })
  memo?: string;

  @Prop({
    type: String,
    enum: ["open", "submitted", "delivered", "expired"],
    default: "open",
  })
  status: CrossChainIntentStatus;

  @Prop()
  messageId?: string;

  @Prop({ required: true })
  expiresAt: Date;
}

export const CrossChainIntentSchema =
  SchemaFactory.createForClass(CrossChainIntent);
