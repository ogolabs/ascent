import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type UserDocument = HydratedDocument<User>;

export type OAuthProviderName = "google" | "apple";

export interface UserSpendingLimits {
  perTxUsd?: number | null;
  dailyUsd?: number | null;
}

@Schema({ collection: "users", timestamps: true })
export class User {
  @Prop({ required: true, unique: true, index: true })
  openfortPlayerId: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  walletAddress: string;

  @Prop({ unique: true, sparse: true, lowercase: true, trim: true })
  handle?: string;

  @Prop({ lowercase: true, trim: true })
  email?: string;

  @Prop({ trim: true })
  name?: string;

  @Prop()
  avatarUrl?: string;

  @Prop({ unique: true, sparse: true })
  googleSub?: string;

  @Prop({ unique: true, sparse: true })
  appleSub?: string;

  @Prop({ type: [String], enum: ["google", "apple"], default: [] })
  linkedProviders: OAuthProviderName[];

  @Prop({ default: 5201420 })
  chainId: number;

  @Prop({
    type: {
      perTxUsd: { type: Number, required: false },
      dailyUsd: { type: Number, required: false },
    },
    required: false,
    _id: false,
  })
  spendingLimits?: UserSpendingLimits;

  @Prop({ default: () => new Date() })
  lastLoginAt: Date;

  createdAt?: Date;
  updatedAt?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);
