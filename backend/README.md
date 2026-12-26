# Ascent Backend API

**NestJS + Fastify + MongoDB Atlas + Openfort Managed Cloud + Hyperlane** backend service for the Ascent monorepo, with live **Swagger / OpenAPI 3.0** documentation powered by `@nestjs/swagger`.

## Quickstart

```bash
# From repo root:
npm run backend:install
cp backend/.env.example backend/.env
# Fill in MONGODB_URI, OPENFORT_*, SHIELD_*, GEMINI_API_KEY, optional PAYMENT_LINK_BASE_URL, and Phase 2 values in backend/.env
npm run backend:dev
```

## Swagger / OpenAPI Documentation

- **Live Swagger UI** (when server is running): `http://localhost:3001/docs`
- **Raw OpenAPI JSON**: `http://localhost:3001/docs-json`
- **Exported OpenAPI YAML**: [`docs/api/openapi.yaml`](../docs/api/openapi.yaml)
- Regenerate anytime without a live DB:

```bash
npm run backend:openapi
```

## API Endpoints (OpenAPI v0.4.0 — 29 paths / 30 operations)

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Health & readiness probe |
| `POST` | `/openfort-shield/encryption-session` | Openfort Bearer | Single-use Shield Automatic Recovery session |
| `POST` | `/auth/sync` | Openfort Bearer | Atomic upsert of user + EOA wallet in MongoDB `users` |
| `GET` | `/auth/me` | Openfort Bearer | Fetch synced user profile (including `@handle` & spending limits) |
| `PUT` | `/auth/spending-limits` | Openfort Bearer | Update per-transfer and daily USD spending limits |
| `POST` | `/users/handle` | Openfort Bearer | Reserve or update unique `@handle` |
| `GET` | `/contacts` | Openfort Bearer | List user's saved contact nicknames |
| `POST` | `/contacts/save` | Openfort Bearer | Save or update a friendly contact nickname |
| `DELETE` | `/contacts/:nickname` | Openfort Bearer | Delete a saved contact nickname |
| `GET` | `/contacts/resolve` | Openfort Bearer | Resolve saved nickname, `@handle`, exact email, or EVM address |
| `GET` | `/contacts/recent` | Openfort Bearer | Deduplicated recent outbound stablecoin recipients |
| `GET` | `/prices` | Public | Cached USD prices (`ETN`, `USDC`, `USDT`) via Upstash Redis |
| `GET` | `/relayer/fee-config` | Public | Active Service Fee (`10%`, capped at `$1.50`) + vault/treasury |
| `POST` | `/relayer/sponsor-gas` | Openfort Bearer | Atomic `intentId`-guarded `AscentGasVault.sponsorGas` ETN deficit drip |
| `POST` | `/relayer/broadcast-pair` | Openfort Bearer | Back-to-back broadcast of signed ERC-20 transfer + fee tx pair |
| `GET` | `/hyperlane/routes` | Public | Verified Electroneum core contracts + active/dynamic Warp Routes |
| `POST` | `/hyperlane/quote-bridge` | Openfort Bearer | Bridge fee quote + unsigned `transferRemote` calldata (blocks outbound to Ascent wallets) |
| `GET` | `/hyperlane/status/:messageId` | Public | Mailbox delivery status + Hyperlane Explorer link |
| `POST` | `/hyperlane/payment-intent` | Openfort Bearer | Create cross-chain funding or payment link intent |
| `GET` | `/hyperlane/payment-intent/:intentCode` | Public | Fetch cross-chain link payload (auto-promotes `submitted` → `delivered`) |
| `POST` | `/hyperlane/payment-intent/:intentCode/submitted` | Public | Record Hyperlane `messageId` after external payer dispatches `transferRemote` |
| `GET` | `/hyperlane/ica-address` | Openfort Bearer | Resolve remote Interchain Account V3 address |
| `POST` | `/hyperlane/ica-call-preview` | Openfort Bearer | Preview unsigned ICA V3 `callRemote` payload |
| `GET` | `/transactions` | Openfort Bearer | Paginated confirmed transaction history with counterparty labels |
| `POST` | `/indexer/tick` | `x-indexer-secret` | Idempotent block scan trigger for Google Cloud Scheduler |
| `POST` | `/ai/chat` | Openfort Bearer | Read + draft-only Ascent AI chat (Gemini 3.1 Flash-Lite + fallback) |
| `GET` | `/ai/sessions` | Openfort Bearer | List user's past AI chat sessions |
| `POST` | `/ai/sessions/:sessionId/receipt` | Openfort Bearer | Persist completed transfer receipt and close chat session |
| `GET` | `/ai/history` | Openfort Bearer | Fetch saved AI session messages & inline cards (30-day TTL) |
| `DELETE` | `/ai/history` | Openfort Bearer | Clear saved AI session history |

## Stage 1 Deployment (Google Cloud Run — Portable Docker Image)

1. Build & push [`Dockerfile`](./Dockerfile) to Google Artifact Registry (or AWS ECR / Fly.io).
2. Deploy [`cloudrun.yaml`](./cloudrun.yaml) (`minScale: 0`, `maxScale: 100`, free tier).
3. Create a free **Google Cloud Scheduler** job sending `POST /indexer/tick` with header `x-indexer-secret`.

## Verification Scripts

```bash
npm run backend:typecheck
npm run backend:lint
npm run backend:test
npm run backend:build
```
