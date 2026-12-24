import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type SavedContactDocument = HydratedDocument<SavedContact>;

@Schema({ collection: "savedContacts", timestamps: true })
export class SavedContact {
  @Prop({ required: true, index: true })
  playerId: string;

  @Prop({ required: true, trim: true })
  nickname: string;

  @Prop({ required: true, lowercase: true, trim: true })
  nicknameNormalized: string;

  @Prop({ required: true, lowercase: true, trim: true })
  walletAddress: string;

  @Prop({ lowercase: true, trim: true })
  handle?: string;

  @Prop({ lowercase: true, trim: true })
  email?: string;

  createdAt?: Date;
  updatedAt?: Date;
}

export const SavedContactSchema = SchemaFactory.createForClass(SavedContact);
SavedContactSchema.index(
  { playerId: 1, nicknameNormalized: 1 },
  { unique: true }
);
