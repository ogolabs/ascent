# Phase 2 — `AscentGasVault.sol`, Hyperlane Verification & Managed Backend

> **Goal**: Verify live Electroneum Hyperlane Warp Route stablecoin contracts, build/test/deploy **`AscentGasVault.sol`** (native `ETN` gas drip vault — never touches user stablecoins), and build the core **100% Managed Cloud** NestJS + Fastify backend modules (`RelayerModule`, `IndexerModule`, `PriceOracleModule`, MongoDB Atlas `feeConfig` & atomic collections, Upstash Redis + BullMQ).
> **Suggested Branch**: `feat/gas-vault-hyperlane-backend` (branched from `staging` after Phase 1 is merged)
> **Prerequisites**: Phase 1 complete and verified
> **Estimated Scope**: Smart contracts (`contracts/`), NestJS backend (`ascent-api`), Stage 1 managed cloud deployment, and `constants/tokens.ts` registry update

---

## STOP — Approval & Branch Check

Before creating any branch, deploying contracts (even on testnet), or provisioning managed cloud services:
1. Confirm Phase 1 is merged into `staging`.
2. Ask the user for approval to create `feat/gas-vault-hyperlane-backend` from `staging`.
3. Confirm testnet faucet/deployer wallet & desired managed cloud target (**Google Cloud Run**, **Fly.io**, or **Railway**).
4. **Never** deploy to Electroneum Mainnet (`52014`) without explicit separate confirmation.

---

## Mandatory Docs & AI Guide Research Checklist

Read the latest official documentation **and** AI/LLM guide docs before coding:
- [ ] **Hyperlane Docs & Registry**: `https://docs.hyperlane.xyz` (check `llms.txt` if present) + `https://github.com/hyperlane-xyz/hyperlane-registry` — verify exact Electroneum (`52014`) Warp Route `USDC` / `USDT` contract addresses, decimals, and ISMs.
- [ ] **Electroneum Smart Chain Docs**: Confirm current RPC endpoints (`52014` & `5201420`), gas pricing, Blockscout API endpoints, and faucet availability.
- [ ] **OpenZeppelin v5 & Foundry / Hardhat Docs**: `Ownable2Step`, `ReentrancyGuard`, `Pausable` best practices.
- [ ] **MongoDB Node / Mongoose ACID Transactions Docs**: `session.withTransaction`, retryable writes, unique compound indexes.
- [ ] **Upstash Redis & BullMQ Docs**: Serverless Redis TLS configuration, atomic rate limiting, and worker retry policies.
- [ ] **Cloudflare & Cloud Run / Fly.io Docs**: Auto-scaling stateless container config and edge caching headers.

---

### Verified Live Hyperlane Contracts (Electroneum Mainnet `52014`)
- **USDC Warp Route** (`EvmHypSynthetic`, 6 dec): `0x3187deAd7A2Bd6770F5Fe81495D1B715926AAe6e` (Ethereum `1`, Base `8453`, Avalanche `43114`)
- **USDT Warp Route** (`EvmHypSynthetic`, 6 dec): `0x48E722f1458b253c2FB0E573F939318D7Dbd54e7` (Ethereum `1`)
- **Mailbox**: `0x3a464f746D23Ab22155710f44dB16dcA53e0775E`
- **Interchain Gas Paymaster**: `0x1A41a365A693b6A7aED1a46316097d290f569F22`
- **Storage Gas Oracle**: `0xcDD89f19b2d00DCB9510BB3fBd5eCeCa761fe5Ab`
- **Interchain Account Router V3**: `0x031a42ee1eca5Cb3a5E2aB8CF93c1199413F1689`

---

## Strict Scope Boundaries

### In Scope
- `AscentGasVault.sol` (holds **only** native `ETN`; `sponsorGas`, `sponsorGasBatch`, `maxGasPerDrip`, `processedIntents`, `onlyRelayer`, `Pausable`, `Ownable2Step`, `withdraw`).
- Comprehensive smart contract unit tests & Electroneum Testnet (`5201420`) deployment.
- Live verification and update of `constants/tokens.ts` (keep `ETN` visible; primary Hyperlane `USDC`/`USDT`; mark legacy `eUSDT`/`eUSDC` read-only).
- NestJS Fastify modules:
  - `RelayerModule`: `POST /relayer/sponsor-gas` (JWT + rate limit + on-chain stablecoin balance check + atomic MongoDB `gasSponsorships` insert + BullMQ multi-relayer EOA pool lease) and `POST /relayer/broadcast-pair` (broadcasts signed Tx 1 + Tx 2 back-to-back).
  - `feeConfig` MongoDB collection (default `feeBps: 1000` = `10%`, `maxFeeAmount: 1_500_000` = `$1.50` for 6-decimal tokens).
  - `PriceOracleModule`: CoinGecko / DefiLlama proxy cached in Upstash Redis (60s TTL) — completely replaces client-side CoinMarketCap key!
  - `IndexerModule`: Background worker streaming confirmed Electroneum blocks into MongoDB `transactions`.
  - `relayerWallets` atomic lease locks + low-ETN alert hook.
- Stage 1 managed cloud deployment config (Dockerfile, health checks, Cloud Run / Fly.io config, `.env.example`).

### Out of Scope (DO NOT implement in Phase 2)
- No mobile `SendTokensModal` UI rewiring or live history screens *(Phase 3)*.
- No AI agent UI or Gemini endpoints *(Phase 4)*.
- No Mini-Apps or WalletConnect v2 *(Phase 5)*.
- No Goals, Claim Links, or Off-Ramp *(Phase 6)*.

---

## Ordered Step-by-Step Implementation Checklist

1. **Create Branch** *(after user approval)*:
   - `git checkout staging && git checkout -b feat/gas-vault-hyperlane-backend`
2. **Verify Hyperlane & Electroneum Token Registry**:
   - Inspect `hyperlane-registry` for Electroneum Mainnet (`52014`) & Testnet (`5201420`).
   - Update `constants/tokens.ts` and `constants/blockchain.ts` with environment-switched (`EXPO_PUBLIC_NETWORK`) config.
3. **Build & Test `AscentGasVault.sol`**:
   - Write minimal, auditable contract using OpenZeppelin v5 (`Ownable2Step`, `ReentrancyGuard`, `Pausable`).
   - Write unit tests covering: normal drip, `sponsorGasBatch`, duplicate `intentId` revert, `maxGasPerDrip` cap revert, unauthorized relayer revert, pause/unpause, owner withdraw.
   - Deploy to **Electroneum Testnet (`5201420`)** and fund with small faucet `ETN` *(ask user before running broadcast)*.
4. **Build NestJS Fastify Core Modules**:
   - Define Mongoose schemas & unique indexes (`feeConfig`, `gasSponsorships`, `relayerWallets`, `transactions`) as specified in `REVAMP_PLAN.md` Section 6.
   - Implement `PriceOracleModule` (with Upstash Redis caching + fallback).
   - Implement `RelayerModule` with atomic `findOneAndUpdate` relayer leases, `gasSponsorships` idempotency guard, on-chain stablecoin balance verification, `sponsorGas` call, and `broadcast-pair` endpoint.
   - Implement `IndexerModule` persisting confirmed token & `ETN` transfers atomically (`{ txHash: 1, logIndex: 1 }` unique).
   - Remove client-side CoinMarketCap calls from `utils/tokenBalanceUtils.ts` and point to NestJS `PriceOracleModule` (remove `EXPO_PUBLIC_COINMARKETCAP_API` from `.env.example`).
5. **Deploy Stage 1 Managed Cloud Stack** *(after user confirmation)*:
   - Provision/verify MongoDB Atlas M0 Replica Set, Upstash Redis Free, and Cloud Run / Fly.io staging deployment behind Cloudflare.

---

## Mandatory Verification Gate

- [ ] **Contracts**: `forge test` / `npx hardhat test` — 100% passing, clean compile, zero critical warnings.
- [ ] **Backend**: `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build` all pass.
- [ ] **Atomic Idempotency Test**: Parallel requests with the same `intentId` trigger **exactly 1** gas drip; duplicate requests return safely without double-sending ETN.
- [ ] **Testnet End-to-End Smoke Test**: Call `/relayer/sponsor-gas` for a `0 ETN` testnet wallet holding test stablecoin → verify `GasSponsored` event lands on `testnet-blockexplorer.electroneum.com` → verify `transactions` collection indexes it.
- [ ] **Mobile**: `npx tsc --noEmit`, `npx expo lint`, `npm test -- --watchAll=false` pass after `constants/tokens.ts` & `tokenBalanceUtils.ts` updates.

---

## Phase Exit & Handoff

1. Report deployed testnet contract address, verified Hyperlane token addresses, API endpoint summary, and all test/lint outputs.
2. **STOP** and ask the user for approval before moving to **[Phase 3 — Core Wallet & Gasless Transfers](./PHASE_3_CORE_WALLET_AND_GASLESS_TRANSFERS.md)**.
