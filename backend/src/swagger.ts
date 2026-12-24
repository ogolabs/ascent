import { DocumentBuilder } from "@nestjs/swagger";

export function buildSwaggerConfig() {
  return new DocumentBuilder()
    .setTitle("Ascent Wallet API")
    .setDescription(
      "Ethical, gasless, self-custodial stablecoin super-app backend on Electroneum Smart Chain (52014 / 5201420). Powered by NestJS + Fastify + MongoDB Atlas + Openfort Managed Cloud."
    )
    .setVersion("0.1.0")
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
    .addTag("Health", "Service health and readiness probes")
    .addTag(
      "Openfort Shield",
      "Authenticated Shield encryption sessions for Automatic Recovery"
    )
    .addTag("Auth", "User profile sync and account metadata")
    .build();
}
