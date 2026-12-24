# Phase 5 — Mini-App Store & Cross-App Portability

> **Goal**: Turn Ascent into Electroneum's **Cross-App Portable Wallet & Mini-App Super-App Hub** — shipping the curated **`Mini-Apps`** tab (sandboxed WebView + EIP-1193 + **`@ascent-wallet/minikit`**), **Tier 1 Cross-App** via **WalletConnect v2 (`@reown/walletkit`)** + **`ascent://` deep links**, Settings session revocation, and 2–3 starter mini-apps. *(Keeps a clean hook for optional Tier 2 Openfort Ecosystem `@openfort/ecosystem-js` at Scale stage.)*
> **Suggested Branch**: `feat/mini-apps-cross-app` (branched from `staging` after Phase 4 is merged)
> **Prerequisites**: Phases 0–4 complete and verified
> **Estimated Scope**: `@ascent-wallet/minikit` package/script + NestJS `MiniAppsModule` + MongoDB `miniApps` & `crossAppSessions` + Mobile Mini-App Store, WebView runtime, WalletConnect v2 & deep links

---

## STOP — Approval & Branch Check

Before creating the branch, installing `@reown/walletkit`, or modifying deep-link config:
1. Confirm Phase 4 is merged into `staging`.
2. Ask the user for approval to create branch `feat/mini-apps-cross-app` from `staging`.
3. Confirm Reown (WalletConnect) Cloud Project ID is available (free tier).

---

## Mandatory Docs & AI Guide Research Checklist

Read the latest official documentation **and** AI/LLM guide docs before coding:
- [ ] **Reown WalletKit Docs & AI Guides**: `https://docs.reown.com` (check `llms.txt` / React Native Expo guide for `@reown/walletkit` + `@walletconnect/react-native-compat` setup).
- [ ] **EIP-1193 & EIP-6963 Specifications**: Standard provider request/event interface & future browser discovery.
- [ ] **`react-native-webview` Security Guide**: `injectedJavaScriptBeforeContentLoaded`, origin whitelisting, blocking unsafe navigation/intents.
- [ ] **Expo Linking / Android App Links / iOS Universal Links Docs**: Handling `ascent://connect`, `ascent://pay`, `ascent://sign`.
- [ ] **Openfort Ecosystem (`@openfort/ecosystem-js`) Docs**: Read only to keep a clean adapter interface for future Tier 2 Scale upgrade.

---

## Strict Scope Boundaries

### In Scope
- `@ascent-wallet/minikit` JS SDK & injected bridge script (`window.ethereum` EIP-1193 locked to Electroneum `52014` + `window.ascent`: `pay()`, `getUser()`, `haptics()`, `share()`).
- `ascent-miniapp.json` manifest schema & validation.
- NestJS `MiniAppsModule` & MongoDB collections (`miniApps`, `crossAppSessions`).
- Mobile `Mini-Apps` tab (upgrading `dapps.tsx`): categories, search, ethical/verified badges, sandboxed WebView container with origin allowlist.
- **Tier 1 External Cross-App**:
  - **WalletConnect v2 (`@reown/walletkit`)** pairing QR scan + `session_proposal` + `session_request`.
  - **`ascent://` deep links** (`ascent://connect`, `ascent://pay`, `ascent://sign`) routing back to the calling app cleanly.
- Native **`CrossAppApprovalSheet`** showing verified app domain/name, icon, chain (`Electroneum 52014`), exact Fee-on-Top / Fee-Inclusive breakdown for `pay()`, and biometric gate.
- Settings → **Connected Cross-Apps** list with **1-tap revoke**.
- 2–3 starter mini-apps demonstrating the ecosystem (e.g., **Merchant POS QR**, **Verified Charity Giving**, **Hyperlane Deposit Bridge**).
- Connect AI agent `searchMiniApps` tool (`MiniAppCard`) to the live registry.

### Out of Scope (DO NOT implement in Phase 5)
- Do not enable paid Openfort Scale (`$599/mo`) Ecosystem add-on unless explicitly approved by the user.
- No Goals & Giving screen, Email Claim Links, or fiat off-ramp *(Phase 6)*.

---

## Ordered Step-by-Step Implementation Checklist

1. **Create Branch** *(after user approval)*:
   - `git checkout staging && git checkout -b feat/mini-apps-cross-app`
2. **Backend Registry & Session Tracking**:
   - Add MongoDB `miniApps` & `crossAppSessions` schemas + indexes.
   - Build `GET /mini-apps`, `POST /mini-apps/submit` (review queue), `GET/DELETE /cross-app/sessions`.
3. **Build `@ascent-wallet/minikit` & WebView Bridge**:
   - Implement `injectedProviderScript` (`window.ethereum` + `window.ascent`) with unique request IDs and strict origin checking before returning accounts.
   - Route `window.ascent.pay()` directly into Ascent's Phase 3 **`AscentGasVault` + signed-pair** native biometric checkout sheet.
4. **Integrate WalletConnect v2 & `ascent://` Deep Links**:
   - Install `@reown/walletkit` and required Expo/RN compat shims; verify `npx expo-doctor`.
   - Extend `QRScanner.tsx` to detect `wc:` URIs alongside `0x` addresses & `@handles`.
   - Build `CrossAppApprovalSheet.tsx` reusing Ascent dark-navy glass tokens.
   - Add **Connected Cross-Apps** section to `app/(tabs)/settings.tsx` with 1-tap disconnect/revoke.
5. **Ship Starter Mini-Apps**:
   - Host 2–3 lightweight demo/starter mini-apps (Vercel/Cloudflare Pages) with valid `ascent-miniapp.json` manifests seeded in staging MongoDB.

---

## Mandatory Verification Gate

- [ ] **Backend**: `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build` all pass.
- [ ] **Mobile**: `npx expo-doctor`, `npx tsc --noEmit`, `npx expo lint`, `npm test -- --watchAll=false` all pass.
- [ ] **Prebuild**: `npx expo prebuild --clean --platform android` succeeds cleanly with `ascent://` intent filters.
- [ ] **Security & Cross-App Tests**:
  - Unlisted/unapproved origin attempting `eth_requestAccounts` or `window.ascent.pay()` is **rejected**.
  - Approved starter mini-app connects, reads address/handle, invokes `window.ascent.pay()`, triggers biometric `CrossAppApprovalSheet`, and settles gaslessly (`0 ETN`).
  - External WalletConnect v2 test dApp pairs via QR, signs a test message with biometric prompt, appears in Settings → **Connected Cross-Apps**, and revokes immediately.
  - `ascent://pay?...` deep link opens confirmation sheet and returns cleanly to caller.

---

## Phase Exit & Handoff

1. Report changed files, MiniKit developer docs/manifest spec summary, and verification results.
2. **STOP** and ask the user for approval before moving to **[Phase 6 — Goals, Growth, Load Testing & Off-Ramp](./PHASE_6_GOALS_GROWTH_LOAD_TEST_AND_OFFRAMP.md)**.
