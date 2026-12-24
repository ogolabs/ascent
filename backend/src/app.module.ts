import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { MongooseModule } from "@nestjs/mongoose";
import { AuthModule } from "./auth/auth.module";
import { validateEnv } from "./config/env.schema";
import { HealthController } from "./health/health.controller";
import { OpenfortModule } from "./openfort/openfort.module";
import { OpenfortShieldModule } from "./openfort-shield/openfort-shield.module";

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
    OpenfortModule,
    OpenfortShieldModule,
    AuthModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
