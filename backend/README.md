# Ascent Backend API

**NestJS + Fastify + MongoDB Atlas + Openfort Managed Cloud** backend service for the Ascent monorepo, with live **Swagger / OpenAPI 3.0** documentation powered by `@nestjs/swagger`.

## Quickstart

```bash
# From repo root:
npm run backend:install
cp backend/.env.example backend/.env
# Fill in MONGODB_URI, OPENFORT_*, and SHIELD_* values in backend/.env
npm run backend:dev
```

## Swagger / OpenAPI Documentation

- **Live Swagger UI** (when server is running): `http://localhost:3001/docs`
- **Raw OpenAPI JSON** (when server is running): `http://localhost:3001/docs-json`
- **Exported OpenAPI YAML** (committed spec generated directly from NestJS Swagger decorators): [`docs/api/openapi.yaml`](../docs/api/openapi.yaml)
- Regenerate the YAML spec anytime without a live database:

```bash
npm --prefix backend run openapi:export
```

## Implemented Phase 1 Endpoints

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Service health probe |
| `POST` | `/openfort-shield/encryption-session` | Openfort Bearer Token | Verifies session via `openfort.iam.getSession` and returns `{ session }` |
| `POST` | `/auth/sync` | Openfort Bearer Token | Atomically upserts user + embedded EOA wallet into MongoDB Atlas `users` |
| `GET` | `/auth/me` | Openfort Bearer Token | Fetches current user's synced profile |

## Verification Scripts

```bash
npm run backend:typecheck
npm run backend:lint
npm run backend:test
npm run backend:build
```
