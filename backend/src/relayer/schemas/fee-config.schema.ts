import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type FeeConfigDocument = HydratedDocument<FeeConfig>;

@Schema({ collection: "feeConfig", timestamps: true })
export class FeeConfig {
  @Prop({ required: true, unique: true, default: "default" })
  key: string;

  @Prop({ required: true, default: 1000 })
  feeBps: number;

  @Prop({ required: true, default: "1500000" })
  maxFeeAmount: string;

  @Prop({ required: true, default: 6 })
  decimals: number;

  @Prop({ default: true })
  enabled: boolean;
}

export const FeeConfigSchema = SchemaFactory.createForClass(FeeConfig);
