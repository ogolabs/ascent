import "reflect-metadata";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from "@nestjs/platform-fastify";
import { SwaggerModule } from "@nestjs/swagger";
import yaml from "js-yaml";
import { AuthController } from "../auth/auth.controller";
import { AuthService } from "../auth/auth.service";
import { OpenfortAuthGuard } from "../auth/guards/openfort-auth.guard";
import { HealthController } from "../health/health.controller";
import { OpenfortService } from "../openfort/openfort.service";
import { OpenfortShieldController } from "../openfort-shield/openfort-shield.controller";
import { buildSwaggerConfig } from "../swagger";

@Module({
  controllers: [HealthController, OpenfortShieldController, AuthController],
  providers: [
    OpenfortAuthGuard,
    { provide: OpenfortService, useValue: {} },
    { provide: AuthService, useValue: {} },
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
