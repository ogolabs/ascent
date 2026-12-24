# Ascent Backend API

This directory hosts the **NestJS + Fastify + MongoDB Atlas** backend service for the Ascent monorepo.

## Planned Architecture

- **Runtime / Framework**: NestJS with `@nestjs/platform-fastify` (stateless, horizontally scalable)
- **Database**: MongoDB Atlas Replica Set (`@nestjs/mongoose` / `mongoose`) with atomic single-document operations and multi-document ACID transactions where required
- **API Documentation**: Live **Swagger / OpenAPI 3.0** docs powered by `@nestjs/swagger` served at `/docs` (and exported to `docs/api/openapi.yaml`)
- **Authentication & Recovery**: Openfort Managed Cloud IAM verification (`AuthModule`) and Shield Automatic Recovery session creation (`OpenfortShieldModule`)

## Status

Placeholder created during monorepo restructuring (`chore/monorepo-setup`). The initial NestJS scaffold, `AuthModule`, `OpenfortShieldModule`, and Swagger documentation will be added on `feat/openfort-auth` (Phase 1).

See [`docs/phases/PHASE_1_OPENFORT_AUTH_AND_RECOVERY.md`](../docs/phases/PHASE_1_OPENFORT_AUTH_AND_RECOVERY.md) for the Phase 1 specification.
