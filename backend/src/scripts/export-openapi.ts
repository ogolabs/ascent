import "reflect-metadata";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from "@nestjs/platform-fastify";
import { SwaggerModule } from "@nestjs/swagger";
import yaml from "js-yaml";
import { AiAgentController } from "../ai-agent/ai-agent.controller";
import { AiAgentService } from "../ai-agent/ai-agent.service";
import { AuthController } from "../auth/auth.controller";
import { AuthService } from "../auth/auth.service";
import { OpenfortAuthGuard } from "../auth/guards/openfort-auth.guard";
import { ContactsController } from "../contacts/contacts.controller";
import { ContactsService } from "../contacts/contacts.service";
import { HealthController } from "../health/health.controller";
import { HyperlaneController } from "../hyperlane/hyperlane.controller";
import { HyperlaneService } from "../hyperlane/hyperlane.service";
import { IndexerController } from "../indexer/indexer.controller";
import { IndexerService } from "../indexer/indexer.service";
import { OpenfortService } from "../openfort/openfort.service";
import { OpenfortShieldController } from "../openfort-shield/openfort-shield.controller";
import { PriceOracleController } from "../price-oracle/price-oracle.controller";
import { PriceOracleService } from "../price-oracle/price-oracle.service";
import { RelayerController } from "../relayer/relayer.controller";
import { RelayerService } from "../relayer/relayer.service";
import { buildSwaggerConfig } from "../swagger";

@Module({
  controllers: [
    HealthController,
    OpenfortShieldController,
    AuthController,
    ContactsController,
    PriceOracleController,
    HyperlaneController,
    RelayerController,
    IndexerController,
    AiAgentController,
  ],
  providers: [
    OpenfortAuthGuard,
    { provide: ConfigService, useValue: { get: () => undefined } },
    { provide: OpenfortService, useValue: {} },
    { provide: AuthService, useValue: {} },
    { provide: ContactsService, useValue: {} },
    { provide: PriceOracleService, useValue: {} },
    { provide: HyperlaneService, useValue: {} },
    { provide: RelayerService, useValue: {} },
    { provide: IndexerService, useValue: {} },
    { provide: AiAgentService, useValue: {} },
  ],
})
class OpenApiExportModule {}

async function exportOpenApi() {
  const app = await NestFactory.create<NestFastifyApplication>(
    OpenApiExportModule,
    new FastifyAdapter(),
    { logger: false }
  );
  const document = SwaggerModule.createDocument(app, buildSwaggerConfig());
  const outputPath = resolve(__dirname, "../../../docs/api/openapi.yaml");

  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(
    outputPath,
    yaml.dump(document, { noRefs: true, lineWidth: 100 }),
    "utf8"
  );

  await app.close();
  console.log(`Exported OpenAPI spec to ${outputPath}`);
}

void exportOpenApi();
