import { DocumentBuilder } from "@nestjs/swagger";

export function buildSwaggerConfig() {
  return new DocumentBuilder()
    .setTitle("Ascent Wallet API")
    .setDescription(
      "Ethical, gasless, self-custodial stablecoin super-app backend on Electroneum Smart Chain (52014 / 5201420). Powered by NestJS + Fastify + MongoDB Atlas + Openfort Managed Cloud + Hyperlane."
    )
    .setVersion("0.4.0")
    .addBearerAuth(
      {
        type: "http",
        scheme: "bearer",
        bearerFormat: "Openfort Session Token",
        description:
          "Openfort IAM access token returned by useUser().getAccessToken()",
      },
      "openfort-bearer"
    )
    .addApiKey(
      {
        type: "apiKey",
        in: "header",
        name: "x-indexer-secret",
        description: "Shared secret for Google Cloud Scheduler POST /indexer/tick",
      },
      "indexer-secret"
    )
    .addTag("Health", "Service health and readiness probes")
    .addTag(
      "Openfort Shield",
      "Authenticated Shield encryption sessions for Automatic Recovery"
    )
    .addTag("Auth", "User profile sync and account metadata")
    .addTag("Contacts", "Unique @handles, recipient resolution, and recent sends")
    .addTag("Price Oracle", "Cached USD token prices (Upstash Redis / fallback)")
    .addTag(
      "Relayer",
      "Gasless ETN sponsorship via AscentGasVault & signed-pair broadcast"
    )
    .addTag(
      "Hyperlane",
      "5-pillar Hyperlane Warp Routes, quotes, status, payment links & ICA V3"
    )
    .addTag("Indexer", "Confirmed transaction history & Cloud Scheduler tick")
    .addTag(
      "AI Agent",
      "Read + draft-only voice/text assistant powered by Gemini"
    )
    .build();
}
