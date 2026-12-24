import "reflect-metadata";
import fastifyCors from "@fastify/cors";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from "@nestjs/platform-fastify";
import { SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "./app.module";
import { buildSwaggerConfig } from "./swagger";

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ logger: true })
  );

  const configService = app.get(ConfigService);
  const port = configService.get<number>("PORT") ?? 3001;
  const corsOrigin = configService.get<string>("CORS_ORIGIN") ?? "*";

  await app.register(fastifyCors, {
    origin: corsOrigin === "*" ? true : corsOrigin.split(",").map((s) => s.trim()),
    credentials: true,
  });

  const swaggerDocument = SwaggerModule.createDocument(app, buildSwaggerConfig());
  SwaggerModule.setup("docs", app, swaggerDocument, {
    customSiteTitle: "Ascent Wallet API — Swagger Docs",
  });

  await app.listen(port, "0.0.0.0");
}

void bootstrap();
