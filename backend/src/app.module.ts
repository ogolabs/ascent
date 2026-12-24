import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { MongooseModule } from "@nestjs/mongoose";
import { AiAgentModule } from "./ai-agent/ai-agent.module";
import { AuthModule } from "./auth/auth.module";
import { BlockchainModule } from "./blockchain/blockchain.module";
import { CacheModule } from "./cache/cache.module";
import { ContactsModule } from "./contacts/contacts.module";
import { validateEnv } from "./config/env.schema";
import { HealthController } from "./health/health.controller";
import { HyperlaneModule } from "./hyperlane/hyperlane.module";
import { IndexerModule } from "./indexer/indexer.module";
import { OpenfortModule } from "./openfort/openfort.module";
import { OpenfortShieldModule } from "./openfort-shield/openfort-shield.module";
import { PriceOracleModule } from "./price-oracle/price-oracle.module";
import { RelayerModule } from "./relayer/relayer.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const uri = configService.get<string>("MONGODB_URI")?.trim();
        if (!uri) {
          throw new Error(
            "MONGODB_URI is required to connect to MongoDB Atlas."
          );
        }
        return {
          uri,
          retryWrites: true,
          w: "majority",
        };
      },
    }),
    CacheModule,
    BlockchainModule,
    OpenfortModule,
    OpenfortShieldModule,
    AuthModule,
    ContactsModule,
    PriceOracleModule,
    HyperlaneModule,
    RelayerModule,
    IndexerModule,
    AiAgentModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
