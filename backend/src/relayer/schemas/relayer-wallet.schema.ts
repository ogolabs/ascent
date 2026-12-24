import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type RelayerWalletDocument = HydratedDocument<RelayerWallet>;

@Schema({ collection: "relayerWallets", timestamps: true })
export class RelayerWallet {
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  address: string;

  @Prop({ default: true, index: true })
  active: boolean;

  @Prop({ type: Date, default: null, index: true })
  lockedUntil: Date | null;

  @Prop({ default: "1000000000000000000" })
  minBalanceWei: string;
}

export const RelayerWalletSchema = SchemaFactory.createForClass(RelayerWallet);
