import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { AuthModule } from "../auth/auth.module";
import { BlockchainModule } from "../blockchain/blockchain.module";
import { CacheModule } from "../cache/cache.module";
import { ContactsModule } from "../contacts/contacts.module";
import { HyperlaneModule } from "../hyperlane/hyperlane.module";
import { IndexerModule } from "../indexer/indexer.module";
import { PriceOracleModule } from "../price-oracle/price-oracle.module";
import { RelayerModule } from "../relayer/relayer.module";
import { AiAgentController } from "./ai-agent.controller";
import { AiAgentService } from "./ai-agent.service";
import { AiSession, AiSessionSchema } from "./schemas/ai-session.schema";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AiSession.name, schema: AiSessionSchema },
    ]),
    AuthModule,
    BlockchainModule,
    CacheModule,
    ContactsModule,
    HyperlaneModule,
    IndexerModule,
    PriceOracleModule,
    RelayerModule,
  ],
  controllers: [AiAgentController],
  providers: [AiAgentService],
  exports: [AiAgentService],
})
export class AiAgentModule {}
