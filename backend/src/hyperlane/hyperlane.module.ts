import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { OpenfortAuthGuard } from "../auth/guards/openfort-auth.guard";
import { User, UserSchema } from "../auth/schemas/user.schema";
import { CacheModule } from "../cache/cache.module";
import { HyperlaneController } from "./hyperlane.controller";
import { HyperlaneService } from "./hyperlane.service";
import {
  CrossChainIntent,
  CrossChainIntentSchema,
} from "./schemas/cross-chain-intent.schema";
import { WarpRoute, WarpRouteSchema } from "./schemas/warp-route.schema";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: WarpRoute.name, schema: WarpRouteSchema },
      { name: CrossChainIntent.name, schema: CrossChainIntentSchema },
      { name: User.name, schema: UserSchema },
    ]),
    CacheModule,
  ],
  controllers: [HyperlaneController],
  providers: [HyperlaneService, OpenfortAuthGuard],
  exports: [HyperlaneService],
})
export class HyperlaneModule {}
