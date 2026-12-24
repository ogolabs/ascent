import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { OpenfortAuthGuard } from "../auth/guards/openfort-auth.guard";
import { User, UserSchema } from "../auth/schemas/user.schema";
import { RelayerController } from "./relayer.controller";
import { RelayerService } from "./relayer.service";
import { FeeConfig, FeeConfigSchema } from "./schemas/fee-config.schema";
import {
  GasSponsorship,
  GasSponsorshipSchema,
} from "./schemas/gas-sponsorship.schema";
import {
  RelayerWallet,
  RelayerWalletSchema,
} from "./schemas/relayer-wallet.schema";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: FeeConfig.name, schema: FeeConfigSchema },
      { name: GasSponsorship.name, schema: GasSponsorshipSchema },
      { name: RelayerWallet.name, schema: RelayerWalletSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [RelayerController],
  providers: [RelayerService, OpenfortAuthGuard],
  exports: [RelayerService],
})
export class RelayerModule {}
