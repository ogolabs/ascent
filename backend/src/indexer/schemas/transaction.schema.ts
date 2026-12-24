import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type IndexedTransactionDocument = HydratedDocument<IndexedTransaction>;

@Schema({ collection: "transactions", timestamps: true })
export class IndexedTransaction {
  @Prop({ required: true, lowercase: true, trim: true })
  txHash: string;

  @Prop({ required: true })
  logIndex: number;

  @Prop({ required: true, index: true })
  blockNumber: number;

  @Prop({
    type: String,
    enum: ["erc20_transfer", "gas_sponsored"],
    required: true,
  })
  kind: "erc20_transfer" | "gas_sponsored";

  @Prop({ required: true, lowercase: true, trim: true })
  tokenAddress: string;

  @Prop({ required: true, lowercase: true, trim: true })
  from: string;

  @Prop({ required: true, lowercase: true, trim: true })
  to: string;

  @Prop({ required: true })
  amountBaseUnits: string;

  @Prop({ required: true })
  chainId: number;

  @Prop({ required: true })
  timestamp: Date;
}

export const IndexedTransactionSchema =
  SchemaFactory.createForClass(IndexedTransaction);

IndexedTransactionSchema.index({ txHash: 1, logIndex: 1 }, { unique: true });
IndexedTransactionSchema.index({ from: 1, blockNumber: -1 });
IndexedTransactionSchema.index({ to: 1, blockNumber: -1 });
