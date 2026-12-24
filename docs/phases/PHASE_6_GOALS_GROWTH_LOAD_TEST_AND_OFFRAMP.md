# Phase 6 — Goals & Giving, Growth Features, Launch Load Testing & Future Off-Ramp

> **Goal**: Replace the legacy `Earn` route with zero-interest **Savings Goals & Optional 2.5% Annual Giving**, ship viral **Email Claim Escrow Links**, harden the entire **100% Managed Cloud** stack for **millions of concurrent users** (`k6` load testing, Atlas sharding readiness, quota upgrades, alerting), and prepare the phase-gated **Local Currency Off-Ramp** adapter (`OffRampModule` + `swap.tsx`).
> **Suggested Branch**: `feat/goals-growth-launch-hardening` (branched from `staging` after Phase 5 is merged)
> **Prerequisites**: Phases 0–5 complete and verified
> **Estimated Scope**: Mobile Goals/Giving/Claim Links/Swap adapter + NestJS `GoalsModule`, `OffRampModule`, atomic `claimLinks` + `k6` load tests + launch readiness checklist

---

## STOP — Approval & Branch Check

Before creating the branch, deploying escrow contracts, running load tests against staging, or enabling off-ramp partners:
1. Confirm Phase 5 is merged into `staging`.
2. Ask the user for approval to create `feat/goals-growth-launch-hardening` from `staging`.
3. **Never** run `k6` load tests against Electroneum Mainnet or paid third-party APIs without explicit budget & target confirmation.
4. **Never** deploy mainnet contracts or flip production billing tiers without explicit user sign-off.

---

## Mandatory Docs & AI Guide Research Checklist

Read the latest official documentation **and** AI/LLM guide docs before coding:
- [ ] **`k6` Load Testing Docs**: Distributed scenarios, ramp-up profiles, thresholds, and p95/p99 latency reporting.
- [ ] **MongoDB Atlas Sharding & Performance Advisor Docs**: Hashed shard keys (`walletAddress` / `userId`), compound index verification (`explain()`), read preference (`secondaryPreferred`) for read-heavy endpoints.
- [ ] **Cloudflare WAF / Rate Limit / Caching Docs**: Edge cache rules for prices, mini-app registry, and DDoS protection.
- [ ] **Licensed Off-Ramp Partner Docs** *(when ready to integrate)*: Yellow Card, Paycrest, Fonbnk, Transak, or MoonPay non-custodial widgets/APIs & regional compliance requirements.
- [ ] **Openfort / Ankr / Gemini / Upstash Quota Upgrade Guides**: Pre-launch scaling limits.

---

## Strict Scope Boundaries

### In Scope
- **Zero-Interest Savings Goals & Optional 2.5% Annual Giving** (replaces legacy `earn.tsx`): labeled self-custodial savings envelopes (*Travel*, *Family Support*, *Emergency*, *Education*) + optional gold/silver threshold annual giving calculator + 1-tap verified charity donations.
- **Viral Email Claim Links** (`claimLinks` MongoDB collection with atomic `PENDING` → `CLAIMED` / `REFUNDED` transitions + audited minimal escrow contract if holding unclaimed funds, refundable after expiry).
- **Pre-Launch High-Concurrency Hardening**:
  - `k6` load test suite targeting staging Cloud Run/Fly.io + Atlas + Redis (simulating 50k–100k concurrent reads, auth checks, and atomic relayer queue bursts).
  - Verify `AscentGasVault.sol` low-ETN alert webhooks (Discord/Telegram/email).
  - Verify `sponsorGasBatch()` throughput under sustained queue depth across 20–100 relayer EOAs.
  - Pre-launch upgrade checklist (Openfort tier, Ankr RPC tier, Gemini tier, MongoDB Atlas M10+ / Sharded cluster, Cloudflare rules).
- **Phase-Gated Off-Ramp Adapter** (`OffRampModule` + `app/(wallet)/swap.tsx`): clean partner adapter interface + Coming Soon / partner selection UI so Ascent carries zero licensing burden until a regulated partner contract is signed.
- Final production security sweep (zero hardcoded keys, zero PII logs, Sentry/crash reporting check, Android Play Store & iOS App Store Guideline 4.8 review check).

### Out of Scope
- Do not build custodial fiat holding accounts or unscreened P2P/lending/interest products.
- Do not enable paid partner contracts or mainnet deployment automatically without user confirmation.

---

## Ordered Step-by-Step Implementation Checklist

1. **Create Branch** *(after user approval)*:
   - `git checkout staging && git checkout -b feat/goals-growth-launch-hardening`
2. **Build Goals & Giving (Replacing Legacy `Earn`)**:
   - NestJS `GoalsModule` + MongoDB `goals` collection.
   - Mobile zero-interest Savings Goals UI + optional 2.5% Annual Giving calculator + inline `GoalCard` hook for AI agent.
   - Remove any remaining `Earn` route/copy references.
3. **Build Atomic Email Claim Escrow Links**:
   - Atomic MongoDB state transitions (`PENDING` → `CLAIMED` / `REFUNDED`) backed by unique `linkId` + expiry job.
   - Mobile "Send by Email" flow + claim deep link handler (`ascent://claim?...`).
4. **Build Phase-Gated `OffRampModule` & `swap.tsx`**:
   - Define clean adapter interface (`quote`, `createWidgetSession`, `webhookVerify`).
   - Show polished local-currency off-ramp coming-soon / partner-ready screen matching `staging` design tokens.
5. **Run Launch Load Tests & Hardening**:
   - Write & execute `k6` scripts against staging environment.
   - Fix any slow MongoDB queries (`explain()`), cache misses, or connection-pool bottlenecks discovered.
   - Verify automated alerts for `AscentGasVault` balance, relayer errors, and Openfort/Gemini quota thresholds.
6. **Final Release Readiness Audit**:
   - Verify `.env` / secrets separation, Android adaptive icon & splash, iOS Sign in with Apple + Private Relay linking, Privacy Policy / Terms links, and clean `eas build --profile production`.

---

## Mandatory Verification Gate

- [ ] **Smart Contracts** *(if escrow added)*: `forge test` / `npx hardhat test` 100% passing.
- [ ] **Backend**: `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build` all pass.
- [ ] **Mobile**: `npx expo-doctor`, `npx tsc --noEmit`, `npx expo lint`, `npm test -- --watchAll=false` all pass.
- [ ] **Race-Condition Test**: Concurrent claim attempts against the same `linkId` result in **exactly 1** successful payout and safe rejection of duplicates.
- [ ] **`k6` Load Test Report**: Document p50/p95/p99 latency, error rate (`<0.1%`), and Atlas/Redis/Cloud Run scaling behavior under burst traffic.
- [ ] **Full Brand & Copy Audit**: Verify compliance with [AGENTS.md](../../AGENTS.md) across every screen (zero forbidden terms, zero Privy strings, zero hardcoded avatars/keys).

---

## Phase Exit & Launch Sign-Off

1. Deliver the final launch readiness report (`k6` results, security checklist, store submission checklist, and managed cloud tier checklist).
2. **STOP** and wait for explicit user approval before any production deployment or app store submission.
