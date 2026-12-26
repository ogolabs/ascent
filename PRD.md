# Ascent Wallet — Product Requirements Document (PRD)

> **Product Name**: Ascent (`Ascent Wallet`)  
> **App Identifiers**: iOS Bundle ID & Android Package `com.ascentwallet.app` · URL Scheme `ascent://` · EAS Project ID `71e5c686-b861-49a4-8c9e-d1c7a4c096a4`  
> **Primary Network**: Electroneum Smart Chain (`ETN-SC`, Mainnet Chain ID `52014`, Testnet Chain ID `5201420`)  
> **Interoperability Layer**: Hyperlane Warp Routes & Interchain Account Router V3  
> **Status**: Active Development — Phases 0–4, Sprints A & B, and Cross-Chain Funding + `/pay` Web implemented; Phases 5–6 planned  
> **Related Docs**: [AGENTS.md](./AGENTS.md) · [REVAMP_PLAN.md](./REVAMP_PLAN.md) · [docs/api/openapi.yaml](./docs/api/openapi.yaml) · [docs/phases/](./docs/phases/)

---

## 1. Executive Summary & Product Vision

**Ascent** is the flagship **ethical, interest-free, AI-agent-first (voice + text), gasless, self-custodial, cross-app stablecoin super-app** and **mini-app ecosystem** on the Electroneum Smart Chain.

Traditional digital wallets fail everyday users in emerging markets because of seed phrases, volatile gas tokens, complex bridging, and intimidating interfaces. Ascent removes every barrier:

- **Sign in with Google** (plus **Sign in with Apple** on iOS) — zero seed phrases to lose or phish, backed by **Openfort Managed Cloud** with Shield Automatic Recovery.
- **Zero Gas Friction (`0 ETN` Required)** — Native `ETN` is hidden completely from the user-facing UI so users see a pure digital-dollar wallet and cannot drain sponsored gas dust. Ascent's native-ETN-only `AscentGasVault.sol` checks the wallet's on-chain `ETN` balance and drips **only the deficit** right before a stablecoin send (skipping the drip entirely when already sufficient).
- **AI-Agent-First Command Center** — A calm voice + text canvas that renders native branded confirmation, receipt, bridge, goal, and mini-app cards inline, always gated by device biometrics.
- **Canonical Multi-Chain Stablecoins** — Powered by live **Hyperlane Warp Routes** connecting Electroneum `USDC` and `USDT` directly to Ethereum, Base, and Avalanche, plus cross-chain payment links, permissionless asset expansion, and Interchain Accounts V3.
- **Portable Wallet & Curated Mini-App Ecosystem** — One Ascent identity powers both curated ethical third-party Mini-Apps inside Ascent and external Electroneum web/mobile apps.

---

## 2. Problem Statement & Target Personas

### Problem Statement
Users sending and saving digital dollars globally face four compounding barriers:
1. **Onboarding friction & key-loss anxiety** from 12/24-word seed phrases.
2. **Gas traps**, where recipients hold spendable stablecoins but cannot transfer them without first acquiring a volatile native gas token.
3. **Fragmented cross-chain liquidity** and hidden transaction fees.
4. **Cluttered, speculative products** that conflict with users seeking calm, transparent, interest-free everyday finance.

### Target Personas

| Persona | Profile | Primary Need | Key Ascent Value |
| :--- | :--- | :--- | :--- |
| **Family Sender / Receiver** | Sends or receives cross-border support on a mid-range/budget Android phone | Send/receive digital dollars with zero crypto jargon or gas errors | Voice/text send, `0 ETN` gasless transfers, transparent capped fee, `@handle` pay |
| **Cross-Border Freelancer / Remote Worker** | Paid in `USDC` or `USDT` across Base, Ethereum, or Electroneum | Receive dollars from any chain into one safe self-custodial wallet | Shareable Hyperlane payment links, 1-tap bridge in/out, downloadable receipts |
| **Everyday Saver** | Protects earnings against local currency volatility | Separate savings goals without interest or speculative risk | Zero-interest Savings Goals, optional annual 2.5% giving calculator |
| **Mini-App Developer** | Builds utilities (airtime, merchant POS, invoicing, charity, escrow) for Electroneum | Instant seedless users, gasless checkout, and cross-chain capability | `@ascent-wallet/minikit` WebView bridge, Hyperlane ICA V3, curated store distribution |
| **External dApp User** | Interacts with Electroneum web/mobile apps outside Ascent | Use one portable, biometric-secured wallet everywhere | WalletConnect v2, `ascent://` deep links, 1-tap session revocation |

---

## 3. Brand Promises & Non-Negotiable Ethical Guardrails

1. **True Self-Custody, Zero Seed Phrases**
   - Plaintext private keys never leave the user's device, are never logged, and are never stored on Ascent's backend.
   - No custom cryptography or hand-rolled key splitting — exclusively battle-tested **Openfort Managed Cloud** (`AccountTypeEnum.EOA` + Shield Automatic Recovery).
2. **Zero Gas Friction (`0 ETN` Required)**
   - Users never need to hold or acquire `ETN` to send stablecoins.
   - Native `ETN` is hidden from the user-facing UI so users cannot accidentally send out leftover sponsored gas dust; `RelayerService` checks existing `ETN` and tops up only the exact deficit needed for each transfer.
3. **Ethical & Interest-Free by Design**
   - Strictly **zero** interest-bearing products, lending, borrowing, margin, leverage, perpetuals, derivatives, options, futures, or gambling/prediction features.
   - Plain, welcoming, universal everyday English throughout UI, docs, and AI prompts — no technical crypto jargon on consumer screens.
4. **Transparent, Flat-Rate Service Fee**
   - Formula: `fee = min(amount * feeBps / 10_000, maxFeeAmount)` — defaulting to **10% (`1000 bps`)**, capped at **`$1.50`**, stored in MongoDB `feeConfig` and validated server-side.
   - Default mode is **Fee-on-Top** (`feeInclusive: false`) with an interactive user toggle to **Fee-Inclusive** (`feeInclusive: true`).
   - Exact recipient amount, Service Fee, and `$0.00` Network Gas are always disclosed before biometric signing.
5. **No Smart Contract Custodies User Stablecoins**
   - `AscentGasVault.sol` holds **only** native `ETN` funded by Ascent.
   - Transfers are **direct ERC-20 `transfer()` calls** signed by the user's Openfort wallet (never requires ERC-20 `approve()` allowances to an Ascent router contract).

---

## 4. Scope & Explicit Non-Goals

### In Scope (Core Platform)
- Seedless self-custodial onboarding, recovery, and account linking.
- Zero-gas stablecoin transfers with signed-pair broadcast and transparent capped Service Fee.
- Full 5-pillar Hyperlane interoperability layer on Electroneum (`52014`).
- AI-agent-first voice + text home canvas with inline native confirmation/receipt cards.
- Classic portfolio view, transaction history, zero-interest Savings Goals & optional annual 2.5% giving calculator.
- Curated ethical Mini-App runtime (`@ascent-wallet/minikit`) + portable cross-app wallet (WalletConnect v2 + `ascent://`).
- Atomic viral email/link claims & partner-gated spot local currency rails.
- Live Swagger / OpenAPI 3.0 backend documentation (`/docs` + `docs/api/openapi.yaml`).

### Explicit Non-Goals (Out of Core Scope)
- **No vertical consumer apps built monolithically into core**: Utilities such as mobile airtime, utility bills, merchant QR point-of-sale, freelance invoicing, escrow marketplaces, and bill splitting are intentionally enabled for **third-party curated Mini-Apps** rather than bloated into the core wallet.
- **No interest-bearing savings, lending, leverage, derivatives, or gambling** anywhere in core or the Mini-App allowlist.
- **No self-hosted infrastructure**: 100% managed cloud services (zero bare-metal/VM maintenance).
- **No legacy Privy SDK** (`@privy-io/*`).

---

## 5. Detailed Functional Requirements

### FR-1 — Seedless Self-Custody, Social Auth & Automatic Recovery *(Phase 1 — Implemented)*
- **Providers**: Google Sign-In on Android; Google Sign-In **plus Sign in with Apple** on iOS (App Store Guideline 4.8).
- **Account Linking**: Explicit Google ↔ Apple linking in Settings (`linkOauth`) to prevent duplicate wallets caused by Apple Private Relay (`@privaterelay.appleid.com`).
- **Embedded EOA**: Auto-provisions or recovers the user's Openfort Embedded EOA on Electroneum (`52014` mainnet / `5201420` testnet switched via `EXPO_PUBLIC_NETWORK`).
- **Authenticated Shield Recovery**: Mobile fetches short-lived encryption sessions via `getEncryptionSession` attaching `Authorization: Bearer <accessToken>` to `POST /openfort-shield/encryption-session` (Shield secrets stay strictly server-side).
- **Biometric Security & Key Export**: Optional Face ID / Fingerprint app lock (`BiometricUnlockOverlay`), plus biometric-gated **Export Private Key** modal in Settings (masked by default, Reveal/Hide toggle, Copy warning, wiped immediately from state on close/unmount).
- **Acceptance Criteria**:
  - Signing in with Google creates an EOA wallet on Electroneum and syncs atomically to MongoDB `users` (`POST /auth/sync`).
  - Reinstalling the app and signing in with the same account automatically recovers the exact same wallet address with zero seed phrase.
  - Zero private keys or Shield secrets appear in logs or client bundles.

### FR-2 — Gasless Stablecoin Transfers & Fee Engine *(Phase 2 & Phase 3 — Implemented)*
- **Gas Vault (`AscentGasVault.sol`)**: Holds only native `ETN`; supports `sponsorGas` and `sponsorGasBatch`; guarded by `onlyRelayer`, `maxGasPerDrip`, `processedIntents` replay protection, `Pausable`, `ReentrancyGuard`, and `Ownable2Step`.
- **Atomic Sponsorship (`POST /relayer/sponsor-gas`)**:
  - Verifies Openfort IAM Bearer session + rate limit (20 req/min/user via Upstash Redis).
  - Validates on-chain stablecoin balance (`balanceOf(userWallet) >= totalUserDebit`).
  - Checks on-chain `ETN` balance and computes `deficitWei = max(0, requiredGasWei - currentEtnBalance)`. If `deficitWei === 0`, skips the vault call and returns `status: "sufficient"` (`gasDripWei: "0"`); otherwise drips only `deficitWei`.
  - Enforces unique `intentId` idempotency in MongoDB `gasSponsorships` via atomic `findOneAndUpdate` + `$setOnInsert`.
  - Acquires an atomic `relayerWallets` lease before dripping exact estimated max gas (`140,000 * gasPrice * 120%`).
- **Signed-Pair Broadcast (`POST /relayer/broadcast-pair`)**: User signs direct ERC-20 `transfer()` principal (`nonce N`) and Service Fee (`nonce N+1`) in memory; backend broadcasts back-to-back to prevent split settlement.
- **UX Features (Phase 3)**: Interactive **Fee-on-Top** (default) / **Fee-Inclusive** toggle, `@handle` resolution & contacts, QR code scanning (EIP-681 + Ascent `@handle`), and branded PNG receipts.
- **Acceptance Criteria**:
  - Parallel duplicate requests with the same `intentId` trigger **exactly 1** gas drip.
  - A `0 ETN` wallet holding sufficient `USDC`/`USDT` completes a transfer without holding any `ETN`.
  - Every confirmation screen displays exact amount, recipient, Service Fee, fee mode, and `$0.00` network gas before biometric approval.

### FR-3 — 5-Pillar Hyperlane Interoperability *(Backend, Mobile Bridge/Funding UI & `/pay` Web — Implemented · ICA V3 Mini-App UI in Phase 5)*
Leverages Electroneum's live Hyperlane infrastructure from Day Zero:
1. **1-Tap Cross-Chain Bridge (Out & In)**: `POST /hyperlane/quote-bridge` quotes on-chain `quoteGasPayment` and builds unsigned `transferRemote` (plus inbound `approve`) calldata for `USDC` (↔ Ethereum, Base, Avalanche) and `USDT` (↔ Ethereum); `GET /hyperlane/status/:messageId` checks Mailbox `delivered(bytes32)` with Hyperlane Explorer links.
   - **Outbound Bridge Safety Rule**: Outbound bridges strictly require an **external `0x` wallet or exchange address** on the destination chain. Bridging outbound to the user's own or any other Ascent wallet, `@handle`, or email on another chain is blocked on both backend (`HyperlaneService`, AI agent) and mobile (`BridgeQuoteCard`, `useHyperlaneBridge`) because Ascent supports Electroneum only.
2. **Canonical Unified Stablecoin Rails**: Primary Warp Route `USDC` (`0x3187deAd7A2Bd6770F5Fe81495D1B715926AAe6e`) and `USDT` (`0x48E722f1458b253c2FB0E573F939318D7Dbd54e7`).
3. **Permissionless Ethical Asset Expansion**: MongoDB `warpRoutes` collection dynamically merges new verified gold-backed tokens, regional fiat stablecoins, or extra EVM chains into `GET /hyperlane/routes` with zero app redeploys.
4. **Shareable Cross-Chain Payment & Self-Funding Links**: `POST /hyperlane/payment-intent`, `GET /hyperlane/payment-intent/:intentCode`, and `POST /hyperlane/payment-intent/:intentCode/submitted` power both inbound self-funding (`purpose: "fund"`) and payment requests (`purpose: "request"`) via the standalone branded `/pay/<intentCode>` web app (`web/`), with live delivery polling and automatic promotion to `delivered`.
5. **Cross-Chain Mini-Apps via Interchain Accounts V3**: `GET /hyperlane/ica-address` and `POST /hyperlane/ica-call-preview` resolve deterministic remote ICAs and preview `callRemote` payloads using Electroneum's live `InterchainAccountRouter V3` (`0x031a42ee1eca5Cb3a5E2aB8CF93c1199413F1689`).
- **Acceptance Criteria**:
  - `GET /hyperlane/routes` returns verified Electroneum core contracts + active Warp Routes.
  - Bridge quotes produce valid 32-byte left-padded Hyperlane recipients and accurate `transferRemote` calldata.
  - Outbound `quoteBridge` rejects any registered Ascent wallet address; inbound funding links deliver directly into Electroneum and track submission through delivery.

### FR-4 — AI-Agent-First Command Interface *(Phase 4A & Sprints A–B — Implemented)*
- **Primary `Ascent` Home Tab**:
  - **Top Collapsible Balance Header Pill** (`#07396A`): live USD balance, privacy eye toggle, quick Receive / QR Scan / Past Chats / New Chat buttons (taps expand stablecoin breakdown drawer with `Send` & `Activity`).
  - **Center Generative UI Stream**: renders **branded native cards inline** (`BalanceCard`, `TransferConfirmCard` with fee toggle & `GradientButton`, `ReceiptCard`, `ReceiveCard`, `HistoryCard`, `BridgeQuoteCard`, `PaymentLinkCard`, `MiniAppCard`, `GoalCard`, `CrossAppApprovalSheet`) — never plain chat bubbles for financial actions.
  - **Bottom Persistent Voice + Text Dock**: animated **Ascent Voice Orb** (`["#5CC6FF", "#EFEDCE"]` with `#AAF1FF` pulse ring) supporting continuous hands-free voice turns and tap-to-interrupt barge-in, text input (`bg-[#EFEDCE1F] border border-[#5CC6FF] rounded-2xl`), and direct-message quick-action chips (`Balance`, `Send`, `Receive`, `History`, `Bridge`, `Impact`, `Mini-Apps`).
- **Memory, Contacts & Limits**:
  - **Persisted Receipts & Past Chats**: Sessions store inline card payloads and completed transfer receipts (`GET /ai/sessions`, `POST /ai/sessions/:sessionId/receipt`) viewable in `PastChatsModal`.
  - **Saved Contact Nicknames**: Users can save and manage friendly nicknames (e.g. `"Save @alex as Mom"`) via AI tools or `SavedContactsModal` (`GET /contacts`, `POST /contacts/save`, `DELETE /contacts/:nickname`).
  - **Mistake Protection & Spending Limits**: Configurable per-transfer and daily limits (`PUT /auth/spending-limits`, `SpendingLimitsModal`), server-side `perTxUsd` enforcement in `RelayerService.sponsorGas`, plus 5-minute duplicate-send and ≥50% balance warnings.
- **Model & Safety Guardrails**: NestJS `AiAgentModule` backed by **Gemini 3.1 Flash-Lite** (with **Gemini 3.5 Flash-Lite** fallback, configurable via `AI_MODEL` / `AI_FALLBACK_MODEL`) function calling with strict Zod output validation. **Every write action requires explicit user confirmation + biometric authentication** — the AI can never sign or move funds silently.

### FR-5 — Wallet Drawer, Activity & Impact *(Activity & Impact Implemented · Savings Goals in Phase 6)*
- Accessible directly from the **Ascent** tab's collapsible Balance Header Pill and inline cards (no standalone `Wallet` tab).
- Shows canonical Hyperlane `USDC` and `USDT` balances (`ETN` is hidden from the UI), plus quick **Send**, **Receive** (**Fund from Chain** + **Payment Link**), and **Activity**.
- Grouped live transaction history backed by MongoDB `transactions` (`GET /transactions`), pairing outbound principal + Service Fee, enriching counterparty labels (saved nickname → `@handle` → name), and offering **All / Sent / Received** filter pills.
- **Impact & Zero-Interest Savings Goals**: Optional annual `2.5%` on-chain **Impact** contribution calculator implemented in AI; dedicated self-custodial zero-interest Savings Goals envelopes planned for Phase 6.

### FR-6 — Curated Ethical Mini-App Ecosystem & Cross-App Portable Wallet *(Phase 5 Planned)*
- **Mini-App Store (`Mini-Apps` Tab)**: Screened, compliant third-party apps (e.g., mobile airtime/bills, merchant QR POS, freelance invoicing, transparent charity, milestone escrow).
- **Mini-App Runtime (`@ascent-wallet/minikit`)**: Sandboxed WebView bridge exposing login identity, balance reads, zero-gas checkout requests, and biometric-gated signing + Hyperlane ICA V3 hooks.
- **Cross-App Portable Wallet**:
  - Launch (`$0`): **WalletConnect v2 (`@reown/walletkit`)** + **`ascent://` deep links** for external Electroneum web/mobile apps.
  - Scale option: Openfort Ecosystem EIP-6963 browser/web integration.
  - **Connected Cross-Apps** screen in Settings with 1-tap session revocation.

### FR-7 — Growth & Partner-Gated Local Currency Rails *(Phase 6 Planned)*
- **Viral Email/Link Claim Transfers**: Send stablecoins to recipients without an Ascent account yet; MongoDB atomic state machine ensures single-claim redemption or 7-day automatic refund.
- **Instant Spot Local Currency On/Off-Ramp**: Modular `OffRampModule` / `swap.tsx` adapter slot (strictly partner-gated) enabling instant spot cash-in/out via regional licensed payment partners (zero deferred interest or leverage).

### FR-8 — Developer & API Documentation *(Implemented)*
- Live **Swagger UI** served from NestJS at `/docs` (with raw JSON at `/docs-json`).
- Versioned **OpenAPI 3.0 YAML** spec exported cleanly to [docs/api/openapi.yaml](./docs/api/openapi.yaml) via `npm run backend:openapi` (29 paths / 30 operations as of v`0.4.0`).

---

## 6. Non-Functional Requirements (NFRs)

| Category | Requirement |
| :--- | :--- |
| **Scalability** | Stateless NestJS + Fastify containers auto-scaling `0 → 100+` instances (Google Cloud Run; portable `Dockerfile` works on AWS/Fly.io/Railway). Designed for millions of concurrent users via MongoDB Atlas Replica Set read replicas + Upstash Redis + Cloudflare Edge + managed Ankr RPC. |
| **Atomicity & Idempotency** | Single-document atomic operators (`findOneAndUpdate`, `$setOnInsert`, `$addToSet`) + unique compound indexes (`intentId`, `{ txHash, logIndex }`, `openfortPlayerId`, `walletAddress`, sparse `handle`/`googleSub`/`appleSub`). Multi-collection writes use MongoDB ACID `session.withTransaction(...)`. |
| **Cost Efficiency** | Stage 1 runs at **~$0/mo**: MongoDB Atlas M0 free tier, Upstash Redis free tier, Cloudflare free tier, Google Cloud Run free tier (2M req/mo) + Cloud Scheduler free job triggering `POST /indexer/tick`, Openfort free tier. |
| **Performance** | Cached price/balance reads `< 300ms` p95 from edge/API; splash transitions smoothly once fonts + session resolve; smooth 60fps animations on mid-range Android devices. |
| **Security & Privacy** | Openfort IAM Bearer verification on all protected routes; Shield secrets, `RELAYER_PRIVATE_KEY`, and `INDEXER_SECRET` strictly server-side; zero sensitive console logs; biometric gating on signing & key export; client never hammers public Electroneum RPCs for prices/history. |
| **Compliance & Quality** | App Store Guideline 4.8 (Apple Sign-In on iOS alongside Google); Android CNG prebuild cleanliness; every phase passes `expo-doctor`, `tsc --noEmit`, `eslint --max-warnings=0`, unit tests, and `forge test`. |

---

## 7. System Architecture, Monorepo Layout & Verified Contracts

### Monorepo Structure (Isolated Per-Folder `node_modules`)
```text
ascent/
├── AGENTS.md                 # Brand system & AI agent engineering constitution
├── PRD.md                    # This Product Requirements Document
├── REVAMP_PLAN.md            # Deep architecture, scaling & budget blueprint
├── package.json              # Root convenience task runner (mobile:*, backend:*, web:*, contracts:*)
├── mobile/                   # Expo SDK 58 / RN 0.88.2 / React 19.3 / NativeWind v4 / Openfort v2
├── backend/                  # NestJS 11 / Fastify 5 / Mongoose / Upstash Redis / Hyperlane / Gemini / Swagger
├── web/                      # Vite 6 / React 19 / viem / Vitest standalone /pay/<intentCode> funding app
├── contracts/                # Foundry 1.1 / Solc 0.8.28 / OpenZeppelin v5 (AscentGasVault, TestERC20)
└── docs/
    ├── api/openapi.yaml      # Generated OpenAPI 3.0.0 spec (29 paths / 30 operations, v0.4.0)
    └── phases/               # Ordered phase execution guides (Phase 0 – Phase 6)
```

### Verified On-Chain Hyperlane Contracts (Electroneum Mainnet `52014`)
| Contract / Asset | Address | Notes |
| :--- | :--- | :--- |
| **USDC Warp Route** | `0x3187deAd7A2Bd6770F5Fe81495D1B715926AAe6e` | `EvmHypSynthetic` · 6 dec · ↔ Ethereum (`1`), Base (`8453`), Avalanche (`43114`) |
| **USDT Warp Route** | `0x48E722f1458b253c2FB0E573F939318D7Dbd54e7` | `EvmHypSynthetic` · 6 dec · ↔ Ethereum (`1`) |
| **Hyperlane Mailbox** | `0x3a464f746D23Ab22155710f44dB16dcA53e0775E` | Delivery verification (`delivered(bytes32)`) |
| **Interchain Gas Paymaster** | `0x1A41a365A693b6A7aED1a46316097d290f569F22` | Cross-chain gas payments |
| **Storage Gas Oracle** | `0xcDD89f19b2d00DCB9510BB3fBd5eCeCa761fe5Ab` | Remote gas pricing |
| **Interchain Account Router V3** | `0x031a42ee1eca5Cb3a5E2aB8CF93c1199413F1689` | Remote execution for cross-chain Mini-Apps |

### Backend API Surface (`backend/` — OpenAPI v`0.4.0`, 29 paths / 30 operations)
- **Health**: `GET /health`
- **Auth, Limits & Recovery**: `POST /openfort-shield/encryption-session`, `POST /auth/sync`, `GET /auth/me`, `PUT /auth/spending-limits`, `POST /users/handle`
- **Contacts**: `GET /contacts`, `POST /contacts/save`, `DELETE /contacts/:nickname`, `GET /contacts/resolve`, `GET /contacts/recent`
- **Price Oracle**: `GET /prices`
- **Relayer & Fee Engine**: `GET /relayer/fee-config`, `POST /relayer/sponsor-gas`, `POST /relayer/broadcast-pair`
- **Hyperlane (5 Pillars)**: `GET /hyperlane/routes`, `POST /hyperlane/quote-bridge`, `GET /hyperlane/status/:messageId`, `POST /hyperlane/payment-intent`, `GET /hyperlane/payment-intent/:intentCode`, `POST /hyperlane/payment-intent/:intentCode/submitted`, `GET /hyperlane/ica-address`, `POST /hyperlane/ica-call-preview`
- **Indexer**: `GET /transactions`, `POST /indexer/tick` (`x-indexer-secret`)
- **Ascent AI Agent**: `POST /ai/chat`, `GET /ai/sessions`, `POST /ai/sessions/:sessionId/receipt`, `GET /ai/history`, `DELETE /ai/history`

---

## 8. Information Architecture & Visual Design Standards

All screens strictly follow [AGENTS.md](./AGENTS.md):

- **3-Tab Navigation** *(no standalone `Wallet` tab)*:
  1. **Ascent** — Primary voice + text command center with collapsible Balance Pill (`Send`, `Receive`, `Activity`), and inline generative cards.
  2. **Mini-Apps** — Curated ethical Electroneum Super-App Store & active sessions.
  3. **Settings** — Profile, Linked Accounts (Google ↔ Apple), Biometric Unlock, Export Private Key, Connected Cross-Apps (1-tap revoke), Spending Limits, Voice & Language.
- **Visual Tokens**: Dark Navy `#0F214D` canvas, `#07396A` hero/token cards, `#1E2A4A` modal sheets, Champagne `#EFEDCE` & Electric Sky `#5CC6FF` signature horizontal gradient CTAs, `#F21B1B` destructive actions.
- **Typography**: Poppins (headings/balances), Inter (body/chat), Be Vietnam Pro (buttons/CTAs).
- **Brand Assets**: Only the 4 official geometric chevron + 2×2 diamond lattice logos (`ascent-logo-*`, `full-logo-*`).

---

## 9. Business Model & Unit Economics

| Revenue Stream | Formula / Pricing | Notes |
| :--- | :--- | :--- |
| **Transparent Transfer Service Fee** | `10%` (`1000 bps`), capped at **`$1.50`** | Configurable in MongoDB `feeConfig`. Fee-on-Top default with Fee-Inclusive toggle. |
| **Gas Sponsorship Margin** | Electroneum native `ETN` transfer gas is sub-cent; Ascent drips exact max gas from `AscentGasVault.sol` | Funded sustainably out of the capped Service Fee with high gross margin. |
| **Future Partner Revenue Share** *(Optional)* | Flat/transparent fee split with licensed spot local-currency ramp partners & featured Mini-Apps | Zero interest spread, zero speculative/leverage revenue. |

---

## 10. Phased Delivery Roadmap & Status

| Phase | Branch | Status | Deliverable Summary |
| :--- | :--- | :--- | :--- |
| **Phase 0** | `chore/expo-sdk59-cleanup` | **Merged (`79e6806`, PR #29)** | Expo SDK 58 stable upgrade, CNG cleanup, Privy removal, bug fixes |
| **Monorepo** | `chore/monorepo-setup` | **Merged (`fff0e71`, PR #30)** | `mobile/` + `backend/` isolated monorepo layout |
| **Phase 1** | `feat/openfort-auth` | **Pushed (`a32df94`)** | Openfort v2 auth + Shield recovery, NestJS + Swagger `/docs`, `com.ascentwallet.app` |
| **Phase 2** | `feat/gas-vault-hyperlane-backend` | **Pushed (`ccf3793`)** | `AscentGasVault.sol` (Forge), 5-pillar Hyperlane/Relayer/Oracle/Indexer backend, Cloud Run config, mobile registry |
| **Phase 3** | `feat/gasless-wallet-transfers` | **Pushed (`ff11c08`)** | Testnet contracts live (`5201420`), `SendTokensModal` signed-pair gasless send + fee toggle, `@handle`, QR pay, PNG receipts, live history |
| **Phase 4A** | `feat/ai-agent-ui-voice` | **Pushed (`cbd42f3`)** | Gemini 3.1 Flash-Lite `AiAgentModule`, AI-first `Ascent` tab, continuous hands-free Voice Orb, inline cards, biometric/mic fix, 800-line modular refactor |
| **Sprint A** | `feat/ai-contacts-limits-history` | **Pushed (`4201dba`)** | Persisted receipts & Past Chats, saved contact nicknames, spending limits & duplicate-send warnings, grouped Activity history, `"Impact"` terminology polish |
| **Sprint B** | `feat/hyperlane-bridge-payment-links` | **Pushed (`3604b7d`)** | 1-tap mainnet Hyperlane outbound bridge + 10s status polling, shareable payment links, legacy token removal, hard guard blocking outbound bridges to Ascent wallets |
| **Cross-Chain Funding** | `feat/cross-chain-funding-pay-web` | **Pushed (`0c87592`)** | Inbound self-funding flow (`purpose: "fund"`), **Fund from Chain** UI, submission tracking endpoint, standalone `/pay/<intentCode>` Vite web app with live EIP-1193 wallet-switch sync |
| **Phase 5** | `feat/mini-apps-cross-app` | Planned ([guide](./docs/phases/PHASE_5_MINI_APPS_AND_CROSS_APP.md)) | `@ascent-wallet/minikit` WebView bridge, WalletConnect v2, `ascent://` deep links, Settings revoke UI |
| **Phase 6** | `feat/goals-growth-launch-hardening` | Planned ([guide](./docs/phases/PHASE_6_GOALS_GROWTH_LOAD_TEST_AND_OFFRAMP.md)) | Zero-interest Goals & Impact, atomic claim links, `k6` load tests, partner-gated off-ramp |

---

## 11. Success Metrics (KPIs) & Risk Register

### Key Performance Indicators (KPIs)
- **Onboarding Conversion**: `≥ 75%` of app opens reaching an active recovered EOA wallet within `< 15s` via Google/Apple sign-in.
- **Recovery Reliability**: `99.9%+` successful automatic wallet recovery on reinstall with identical address.
- **Gasless Transfer Reliability**: `≥ 99.5%` end-to-end completion rate for `0 ETN` users; `0` double-drip incidents (enforced by unique `intentId`).
- **Unit Economics**: Positive net margin per stablecoin transfer (Service Fee minus actual ETN gas cost).
- **Ecosystem Adoption**: Number of approved ethical Mini-Apps live in the store, cross-chain Hyperlane volume, and Weekly Active Users (WAU) completing ≥ 1 AI-initiated action.
- **Cost Discipline**: Stage 1 monthly cloud infra remains at **`$0–$25/mo`** until active revenue scales.

### Risk Register & Mitigations

| Risk | Severity | Mitigation |
| :--- | :--- | :--- |
| Relayer gas vault drain / abuse | High | `onlyRelayer`, `maxGasPerDrip`, `Pausable`, `Ownable2Step`, JWT + Redis rate limits, on-chain stablecoin balance check, unique `intentId` idempotency, low-balance alerts |
| Split principal/fee broadcast on network drop | Medium | Sign both transactions (`nonce N`, `nonce N+1`) in memory and broadcast back-to-back via `POST /relayer/broadcast-pair`; future EIP-7702 batch upgrade if supported on Electroneum |
| Apple Private Relay duplicate wallet fragmentation | Medium | Explicit **Linked Accounts** UI (`linkOauth`) in Settings linking Apple ↔ Google with clear guidance |
| AI hallucination triggering unintended transfers | Critical | Strict server-side Zod validation, inline native confirmation cards showing exact numbers, and mandatory device biometric approval before any signature |
| Electroneum testnet lacks official Hyperlane deployment | Low | Testnet-only `TestERC20.sol` (`tUSDC`/`tUSDT`) for `5201420` gasless E2E validation; verified live Hyperlane addresses strictly configured for Mainnet (`52014`) |
| Regulatory / local off-ramp compliance | Medium | Strictly spot-only, partner-gated `OffRampModule` with licensed regional providers; Hyperlane Post-Dispatch Hooks ready for future compliance checks |
| RPC rate limiting at high traffic | Medium | Client reads cached NestJS endpoints backed by MongoDB Atlas replicas + Upstash Redis + Cloudflare Edge + managed Ankr RPC |
