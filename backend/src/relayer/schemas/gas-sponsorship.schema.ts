import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type GasSponsorshipDocument = HydratedDocument<GasSponsorship>;

export type GasSponsorshipStatus =
  | "pending"
  | "dripped"
  | "sufficient"
  | "failed";

@Schema({ collection: "gasSponsorships", timestamps: true })
export class GasSponsorship {
  @Prop({ required: true, unique: true, index: true })
  intentId: string;

  @Prop({ required: true, index: true })
  playerId: string;

  @Prop({ required: true, lowercase: true, trim: true })
  userWallet: string;

  @Prop({ required: true, lowercase: true, trim: true })
  tokenAddress: string;

  @Prop({ required: true })
  amountBaseUnits: string;

  @Prop({ required: true })
  serviceFeeBaseUnits: string;

  @Prop({ required: true })
  feeInclusive: boolean;

  @Prop({ required: true })
  gasDripWei: string;

  @Prop({
    type: String,
    enum: ["pending", "dripped", "sufficient", "failed"],
    default: "pending",
  })
  status: GasSponsorshipStatus;

  @Prop()
  txHash?: string;

  @Prop()
  errorMessage?: string;
}

export const GasSponsorshipSchema =
  SchemaFactory.createForClass(GasSponsorship);
