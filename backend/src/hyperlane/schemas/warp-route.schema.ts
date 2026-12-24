import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type WarpRouteDocument = HydratedDocument<WarpRoute>;

@Schema({ _id: false })
export class WarpRouteConnectionSchemaItem {
  @Prop({ required: true, lowercase: true, trim: true })
  chainName: string;

  @Prop({ required: true })
  domainId: number;

  @Prop({ required: true })
  routerAddress: string;

  @Prop({ required: true })
  collateralAddress: string;
}

@Schema({ collection: "warpRoutes", timestamps: true })
export class WarpRoute {
  @Prop({ required: true, unique: true, index: true })
  routeKey: string;

  @Prop({ required: true, uppercase: true, trim: true })
  symbol: string;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true })
  decimals: number;

  @Prop({ required: true })
  electroneumRouter: string;

  @Prop({
    type: String,
    enum: ["EvmHypSynthetic", "EvmHypCollateral"],
    default: "EvmHypSynthetic",
  })
  standard: "EvmHypSynthetic" | "EvmHypCollateral";

  @Prop({
    type: String,
    enum: ["stablecoin", "gold", "regional_fiat"],
    default: "stablecoin",
  })
  category: "stablecoin" | "gold" | "regional_fiat";

  @Prop({ default: true })
  enabled: boolean;

  @Prop({ type: [WarpRouteConnectionSchemaItem], default: [] })
  connections: WarpRouteConnectionSchemaItem[];
}

export const WarpRouteSchema = SchemaFactory.createForClass(WarpRoute);
