# Phase 1 — Openfort Managed Auth & Automatic Recovery

> **Goal**: Replace the Phase 0 auth stub with **Openfort Managed Cloud** (`@openfort/react-native` Embedded EOA for Electroneum `52014` / `5201420`) featuring **Google Sign-In** (Android + iOS), **Sign in with Apple** (iOS, Guideline 4.8), **Shield Automatic Recovery**, and NestJS `AuthModule` + `OpenfortShieldModule` backed by MongoDB Atlas.
> **Suggested Branch**: `feat/openfort-auth` (branched from `staging` after Phase 0 is merged)
> **Prerequisites**: Phase 0 complete and verified
> **Estimated Scope**: Mobile auth/onboarding/settings + initial NestJS Fastify backend scaffold (`AuthModule`, `OpenfortShieldModule`, MongoDB Atlas `users`)

---

## STOP — Approval & Branch Check

Before creating any branch, installing `@openfort/react-native`, or scaffolding the NestJS backend:
1. Confirm Phase 0 is merged into `staging`.
2. Ask the user for approval to create branch `feat/openfort-auth` from `staging` (and confirm whether the NestJS backend lives in a sibling repo or `/backend` folder).
3. Present your plan for each sub-step and **wait for explicit confirmation**.

---

## Mandatory Docs & AI Guide Research Checklist

Read the latest official documentation **and** AI/LLM guide docs before coding:
- [ ] **Openfort AI / LLM Docs**: Check `https://www.openfort.io/docs/llms.txt` (or official Openfort AI docs) for latest SDK APIs.
- [ ] **Openfort React Native / Expo Setup**: `@openfort/react-native` installation, Metro requirements, hooks (`useUser`, `useEmbeddedEthereumWallet`), and `AccountTypeEnum.EOA` custom EVM chain config (`52014` / `5201420`).
- [ ] **Openfort Shield Automatic Recovery Docs**: Backend encryption session creation endpoint and secret key handling.
- [ ] **Openfort Account Linking / Apple Private Relay Docs**: Preventing duplicate wallets for `@privaterelay.appleid.com` users.
- [ ] **`expo-apple-authentication` & Native Google OAuth Docs**: Current SDK 58 configuration.
- [ ] **NestJS Fastify (`@nestjs/platform-fastify`) & Mongoose Docs**: Current setup and official AI guides if available.

---

## Strict Scope Boundaries

### In Scope
- Openfort Managed Cloud setup (`AccountTypeEnum.EOA` with custom Electroneum RPC config for `52014` & `5201420`).
- Google Sign-In on Android; Google Sign-In + Sign in with Apple on iOS with explicit account-linking UI.
- NestJS Fastify initial scaffold with `AuthModule`, `OpenfortShieldModule` (authenticated Shield encryption session endpoint), and MongoDB Atlas `users` collection (unique indexes on `openfortPlayerId`, `walletAddress`, `handle`, sparse `googleSub`/`appleSub`).
- Updating `app/_layout.tsx`, `app/index.tsx`, `app/(auth)/sign-in.tsx`, `components/OnboardingScreen.tsx`, `components/WalletLoginLoader.tsx`, `components/ErrorScreen.tsx`, and `app/(tabs)/settings.tsx` (real avatar/initials, Linked Accounts, Biometric Unlock, Export Recovery Key behind biometrics).
- Enforcing `useEmbeddedEthereumWallet` state machine cleanly before wallet actions.

### Out of Scope (DO NOT implement in Phase 1)
- No `AscentGasVault.sol` deployment or gas sponsorship relayer *(Phase 2)*.
- No stablecoin transfers, `SendTokensModal` rewiring, or live history *(Phase 3)*.
- No AI-Agent-First UI canvas or voice *(Phase 4)*.
- No Mini-Apps or WalletConnect v2 Cross-App sessions *(Phase 5)*.
- No Goals, Claim Links, or Off-Ramp *(Phase 6)*.

---

## Ordered Step-by-Step Implementation Checklist

1. **Create Branch** *(after user approval)*:
   - `git checkout staging && git checkout -b feat/openfort-auth`
2. **Scaffold NestJS Fastify Backend (`ascent-api`)**:
   - Initialize NestJS with `@nestjs/platform-fastify`, `@nestjs/config`, `@nestjs/mongoose`, `zod` validation, and strict TypeScript.
   - Configure MongoDB Atlas M0 Replica Set connection (`retryWrites=true&w=majority`).
   - Implement `users` schema & unique indexes inside `AuthModule`.
   - Implement `OpenfortShieldModule` with authenticated endpoint returning short-lived Shield encryption session tokens (Openfort secret key lives **strictly** in backend env).
   - Add atomic user registration using `findOneAndUpdate` / `$setOnInsert` (or `session.withTransaction` when creating audit logs alongside user).
3. **Install & Configure `@openfort/react-native`**:
   - Install latest compatible `@openfort/react-native` and verify `npx expo-doctor`.
   - Wrap `app/_layout.tsx` with `OpenfortProvider` targeting `EXPO_PUBLIC_NETWORK` (`52014` mainnet or `5201420` testnet).
   - Configure `recovery` to use **Automatic Recovery** pointing to the NestJS `OpenfortShieldModule` endpoint.
4. **Update Auth & Onboarding Flows**:
   - `components/OnboardingScreen.tsx`: update slides to plain, universal copy per [AGENTS.md](../../AGENTS.md) (no seed phrase, zero gas, ethical digital dollars).
   - `app/(auth)/sign-in.tsx`: Google Sign-In button on Android; Google + Apple Sign-In buttons on iOS (styled in Ascent's `#0F214D` glassmorphic design). Remove legacy email OTP form unless user explicitly asks to keep it.
   - `components/WalletLoginLoader.tsx`: update loading copy & handle Openfort state transitions cleanly (`CREATING_ACCOUNT` → `READY`).
   - `components/ErrorScreen.tsx`: hook retry cleanly to Openfort session reset/re-login.
5. **Update Settings & Security Controls**:
   - Display real user profile picture or `#07396A` initials avatar with `#5CC6FF` ring.
   - Add **Linked Accounts** row (link Google ↔ Apple to avoid Private Relay wallet fragmentation).
   - Add biometric-gated **Export Private Key** option (never log or transmit key!).
   - Keep `BiometricUnlockOverlay` working cleanly with app state locking.
   - Update `.env.example` in both mobile and backend with empty placeholders.

---

## Mandatory Verification Gate

- [ ] **Backend**: `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build` all pass.
- [ ] **Mobile**: `npx expo-doctor`, `npx tsc --noEmit`, `npx expo lint`, `npm test -- --watchAll=false` all pass.
- [ ] **Prebuild**: `npx expo prebuild --clean --platform android` succeeds cleanly.
- [ ] **Manual / Device Verification**:
  - New user signs in with Google → Openfort EOA created on Electroneum (`5201420` testnet).
  - Uninstall & reinstall app → sign in with same Google account → **exact same wallet address** recovers automatically with zero seed phrase.
  - Zero private keys or Shield secrets appear in logs or client bundle.
  - Test iOS Apple Sign-In & account linking flow (if iOS simulator/device available).

---

## Phase Exit & Handoff

1. Report files created/edited, Openfort configuration checklist (dashboard keys user must add), and all verification outputs.
2. **STOP** and ask the user for approval before moving to **[Phase 2 — `AscentGasVault.sol`, Hyperlane & Backend](./PHASE_2_GAS_VAULT_HYPERLANE_AND_BACKEND.md)**.
