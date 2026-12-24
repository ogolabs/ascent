# Phase 3 — Core Wallet UX, Gasless Transfers & Live History

> **Goal**: Rewire Ascent's wallet send/receive/history flows to use **`AscentGasVault.sol` gas drip + direct ERC-20 signed-pair broadcast** (`10%` Service Fee capped at `$1.50` paid in the stablecoin, **Fee-on-Top default + interactive Fee-Inclusive toggle**, `Network Gas: $0.00`), keep **`ETN` visible**, deliver live history backed by the MongoDB indexer, add `@handle` contacts, and ship branded PNG receipts.
> **Suggested Branch**: `feat/gasless-wallet-transfers` (branched from `staging` after Phase 2 is merged)
> **Prerequisites**: Phases 0, 1, and 2 complete and verified
> **Estimated Scope**: Mobile wallet screens/modals/hooks + NestJS `ContactsModule` (`@handle` & email lookup)

---

## STOP — Approval & Branch Check

Before creating the branch or editing wallet transfer code:
1. Confirm Phase 2 is merged into `staging` and the staging backend URL is live.
2. Ask the user for explicit approval to create branch `feat/gasless-wallet-transfers` from `staging`.
3. Present your implementation steps and **wait for confirmation**.

---

## Mandatory Docs & AI Guide Research Checklist

Read the latest official documentation **and** AI/LLM guide docs before coding:
- [ ] **`viem` Official Docs**: `encodeFunctionData`, `parseUnits`, `formatUnits`, `prepareTransactionRequest`, and raw signed transaction serialization (`signTransaction`).
- [ ] **`@openfort/react-native` Signing Docs**: Signing raw EIP-1559/legacy transactions with consecutive nonces (`N` and `N+1`) using Embedded EOA.
- [ ] **TanStack Query v5 Docs**: Optimistic updates, cache invalidation, and infinite pagination for transaction history.
- [ ] **Expo Router Typed Routes Docs**: Navigation typing for `token-transactions` and `native-token-transactions`.
- [ ] **`expo-local-authentication` & `react-native-view-shot` Docs**: Biometric signing prompt and receipt PNG capture/share.

---

## Strict Scope Boundaries

### In Scope
- NestJS `ContactsModule`: unique `@handle` reservation/lookup, email-to-address lookup (privacy-safe), and recent recipients.
- Rewriting `hooks/useTokenTransfer.ts` & `hooks/useGasEstimation.ts`:
  - Fetch dynamic `feeConfig` from NestJS (`feeBps`, `maxFeeAmount`).
  - Support **Fee-on-Top** (`feeInclusive: false`, default) and **Fee-Inclusive** (`feeInclusive: true`, user toggle).
  - Step 1: Call `POST /relayer/sponsor-gas` (always drips max ETN gas via `AscentGasVault`).
  - Step 2: Sign two direct ERC-20 `transfer()` calls locally via Openfort (`nonce N` principal → recipient, `nonce N+1` Service Fee in stablecoin → treasury). *(Native `ETN` sends remain standard single transfers.)*
  - Step 3: Submit signed pair to `POST /relayer/broadcast-pair`.
- Updating `SendTokensModal`, `SendTokenForm`, `TransactionPreview` (clear Fee-on-Top / Fee-Inclusive toggle, `Network Gas: $0.00 (Covered by Ascent)`), and `SuccessScreen` (shareable PNG receipt using `full-logo-white.png` / `full-logo-blue.png`).
- Updating `app/(wallet)/receive.tsx` for active Hyperlane stablecoins + `ETN` + `@handle` QR support (and updating `QRScanner.tsx` to parse EIP-681 & `@handle`).
- Implementing live `app/(wallet)/token-transactions.tsx` and `app/(wallet)/native-token-transactions.tsx` powered by NestJS MongoDB indexer endpoints (never polling public RPCs directly!).
- Fixing `home.tsx` balance display (`ETN` visible alongside Hyperlane `USDC`/`USDT`) and wiring real pull-to-refresh.

### Out of Scope (DO NOT implement in Phase 3)
- No AI-Agent-First home canvas redesign or voice integration *(Phase 4)*.
- No Mini-App WebView or WalletConnect v2 *(Phase 5)*.
- No Goals & Giving, Email Claim Links, or Off-Ramp *(Phase 6)*.

---

## Ordered Step-by-Step Implementation Checklist

1. **Create Branch** *(after user approval)*:
   - `git checkout staging && git checkout -b feat/gasless-wallet-transfers`
2. **Backend `ContactsModule` & Fee Config Endpoint**:
   - Expose `GET /config/fees`, `GET /contacts/resolve?query=`, `POST /users/handle`, `GET /transactions`.
   - Enforce atomic unique `@handle` reservation in MongoDB.
3. **Rewrite Transfer & Fee Hooks**:
   - Build exact BigInt fee calculator (`computeServiceFee(amount, decimals, feeBps, maxFeeAmount, feeInclusive)`) with **zero** floating-point money math and **zero** hardcoded `6` vs `18` decimal assumptions.
   - Add unit tests covering `$5`, `$10`, `$15`, `$50`, `$1000`, Fee-on-Top, Fee-Inclusive, dust amounts, and insufficient balance edge cases.
   - Implement biometric gate before invoking Openfort signing.
4. **Update Send, Receive, & Receipt Screens**:
   - Rewire `SendTokenForm` (recipient address / `@handle` / QR scan, Max button auto-toggling Fee-Inclusive).
   - Rewire `TransactionPreview` (interactive **Fee-on-Top ↔ Fee-Inclusive** toggle, exact breakdown, `Network Gas: $0.00 (Covered by Ascent)`).
   - Upgrade `SuccessScreen` with Explorer link & branded PNG receipt share.
   - Update `receive.tsx` copy and QR card.
5. **Implement Live Transaction History**:
   - Build paginated `token-transactions.tsx` and `native-token-transactions.tsx` reading from NestJS MongoDB indexer API with proper empty, loading, and error states.

---

## Mandatory Verification Gate

- [ ] **Backend**: `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build` all pass.
- [ ] **Mobile**: `npx tsc --noEmit`, `npx expo lint`, `npm test -- --watchAll=false` all pass.
- [ ] **Fee Unit Tests**: 100% pass for Fee-on-Top, Fee-Inclusive, 10% rate, `$1.50` cap, and 6/18 decimal precision.
- [ ] **End-to-End Testnet Check**:
  - Account with **`0 ETN`** and test stablecoin sends `$5` (Fee-on-Top) → recipient receives `$5.00`, treasury receives `$0.50`, gas paid by Ascent.
  - Same account sends `$20` (Fee-Inclusive) → recipient receives `$18.50`, treasury receives `$1.50` (cap enforced!).
  - Both txs land in the same/consecutive block and appear immediately in live transaction history.
  - Receipt PNG shares cleanly on device.

---

## Phase Exit & Handoff

1. Report changed files, testnet transaction hashes proving both fee modes, and verification command results.
2. **STOP** and ask the user for approval before moving to **[Phase 4 — AI-Agent-First UI & Voice](./PHASE_4_AI_AGENT_FIRST_UI_AND_VOICE.md)**.
