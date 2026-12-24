# Phase 0 — Expo SDK 58 Upgrade, CNG Reset & `staging` Cleanup

> **Goal**: Bring the `staging` branch cleanly to **Expo SDK 58 (`58.1.5` stable)** (React Native `0.88.2`), remove Privy & duplicate dependencies, switch to Continuous Native Generation (CNG), and fix all existing `staging` bugs before writing any new feature code.
> **Suggested Branch**: `chore/expo-sdk59-cleanup` (branched from `staging`)
> **Prerequisites**: None (starting phase)
> **Estimated Scope**: Mobile repo only (`package.json`, config files, existing `app/`, `components/`, `hooks/`, `modals/` bug fixes)

---

## STOP — Approval & Branch Check

Before making **any** edit, installing packages, or deleting `android/`:
1. Ask the user for explicit approval to create branch `chore/expo-sdk59-cleanup` from `staging`.
2. Confirm whether any local uncommitted work exists on `staging`.
3. Present your exact step-by-step plan for the sub-step you are about to run and **wait for confirmation**.

*(Fixes directly related to this Phase 0 branch stay on this branch; any unrelated feature goes on its own branch.)*

---

## Mandatory Docs & AI Guide Research Checklist

Read the latest official documentation **and** AI/LLM guide docs before changing packages or configs:
- [ ] **Expo AI / LLM docs**: Check `https://docs.expo.dev/llms.txt` (or official Expo AI rules/guide) for current SDK 58 patterns.
- [ ] **Expo SDK 58 Upgrade Guide & Changelog**: `https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/` and `https://expo.dev/changelog`.
- [ ] **Expo CNG / Prebuild Docs**: `https://docs.expo.dev/workflow/continuous-native-generation/`.
- [ ] **React Native 0.88 Release Notes**: Confirm breaking changes affecting Reanimated 4, Gesture/Screens, or Metro.
- [ ] **NativeWind v4 vs v5 Compatibility Docs**: Confirm whether NativeWind v4 cleanly supports Expo SDK 58 / RN `0.88.2` before deciding whether to stay on v4 or migrate to v5 + Tailwind v4.
- [ ] **Expo Lint Docs**: Confirm ESLint flat config setup for `npx expo lint`.

---

## Strict Scope Boundaries

### In Scope
- Branching from `staging`, adopting CNG (removing stale `android/`, updating `.gitignore`).
- Removing Privy packages, `@ethersproject/shims`, and duplicate libraries.
- Adding `viem` explicitly and upgrading to Expo SDK 58 (`58.1.5` stable) via `npx expo install --fix`.
- Updating `metro.config.js`, `tailwind.config.js`, `app.json` (if needed for SDK 58), and `.env.example`.
- Fixing the concrete `staging` bugs listed below and cleaning copy per [AGENTS.md](../../AGENTS.md).
- Configuring `eslint` / `lint` script if missing so `npx expo lint` runs cleanly.

### Out of Scope (DO NOT implement in Phase 0)
- No `@openfort/react-native` auth flow wiring yet *(Phase 1 — only ensure clean placeholder auth guard so app compiles)*.
- No NestJS backend or `AscentGasVault.sol` contracts *(Phase 2)*.
- No gasless transfer rewiring or live history screens *(Phase 3)*.
- No AI agent UI, voice packages, or Mini-Apps WebView bridge *(Phases 4–5)*.
- No Savings Goals / Claim Links / Off-Ramp *(Phase 6)*.

---

## Ordered Step-by-Step Implementation Checklist

1. **Create Branch** *(after user approval)*:
   - `git checkout staging && git checkout -b chore/expo-sdk59-cleanup`
2. **Switch to Continuous Native Generation (CNG)**:
   - Remove stale checked-in `android/` directory.
   - Add `/android` and `/ios` to `.gitignore` if not already ignored.
   - Confirm all permissions, splash, adaptive icon, and plugins live properly in `app.json`.
3. **Remove Privy & Redundant Dependencies**:
   - Uninstall: `@privy-io/expo`, `@privy-io/expo-native-extensions`, `@ethersproject/shims`, `react-qr-code`, `rn-qr-generator`, `react-native-vision-camera`, `@react-native-community/blur`.
   - Move `prettier-plugin-tailwindcss` from `dependencies` to `devDependencies`.
   - Explicitly install `viem` in `dependencies`.
4. **Upgrade to Expo SDK 58 (`58.1.5` stable)**:
   - Run `npx expo install expo@latest` and align dependencies (`react-native-worklets`, `--fix`).
   - Verify NativeWind v4 peer compatibility with RN `0.88.2` (verified working!).
   - Clean up `metro.config.js` (remove `@privy-io/`, `zustand@4`, and `jose` overrides).
   - Update `entrypoint.js` to drop `@ethersproject/shims` (keep `fast-text-encoding` and `react-native-get-random-values` first).
5. **Fix `staging` Codebase Bugs** *(present diff summary before large edits)*:
   - `tailwind.config.js`: add `"./modals/**/*.{js,jsx,ts,tsx}"` to `content`; fix `"3xl": ["32", "120%"]` → `["32px", "120%"]`; add `champagne: "#EFEDCE"`.
   - `hooks/useThemeStyles.ts`: add missing `const { darkMode } = useTheme();`.
   - `app/_layout.tsx`: wrap with `ThemeProvider` (defaulting to Dark Navy `#0F214D`); remove `PrivyProvider` (use a temporary minimal `AuthContext` stub ready for Phase 1 Openfort swap).
   - `app/(tabs)/home.tsx`: fix `$ $ 0.00` formatting bug; fix invalid inline `fontFamily: "font-p_regular_400"` → `"Poppins-Regular"`; replace `"Welcome, let's enjoy DeFi"` copy; replace hardcoded `HolaPow1.jpeg` with clean initials avatar.
   - `app/(tabs)/earn.tsx`: remove all PII `console.log` statements immediately.
   - `app/(tabs)/settings.tsx`: replace hardcoded Unsplash URL with initials avatar placeholder.
   - `modals/SendTokensModal/TransactionPreview.tsx`: fix invalid class `font-p-font-i_regular_400_500`.
   - `modals/SendTokensModal/SendTokensModal.tsx`: pass `walletAddress` prop to `TransactionPreview`.
   - `modals/LogoutModal.tsx`: align `#E53E3E` button with `destructive` (`#F21B1B`).
   - `components/InactiveOverlay.tsx`: replace `bg-blue-500` with `bg-primary` + `ascent-logo-white.png`.
   - `components/ErrorScreen.tsx`: remove Privy import; ensure retry works cleanly on native.
   - `components/OnboardingScreen.tsx` & `app/(auth)/sign-in.tsx`: remove Privy copy & fix invalid inline `fontFamily` strings; wire Welcome modal copy button `onPress`.
   - `app/(wallet)/receive.tsx`: replace `bg-light-text` with `bg-primary`; switch `SafeAreaView` to `react-native-safe-area-context` (also in `swap.tsx`, `token-transactions.tsx`, `native-token-transactions.tsx`).
   - `.env.example`: replace Privy keys with clean placeholder vars (`EXPO_PUBLIC_NETWORK=`, `EXPO_PUBLIC_API_URL=`, `EXPO_PUBLIC_OPENFORT_PUBLISHABLE_KEY=`).
6. **Ensure Quality Scripts Exist**:
   - Confirm `package.json` includes `lint`, `typecheck` (`tsc --noEmit`), and non-watching `test` scripts.

---

## Mandatory Verification Gate

Every check below **must** pass cleanly (fix any errors introduced before reporting done):
- [ ] `npx expo-doctor` — zero blocking issues.
- [ ] `npx tsc --noEmit` — zero TypeScript errors.
- [ ] `npx expo lint` — zero lint errors.
- [ ] `npm test -- --watchAll=false` — all tests pass.
- [ ] `npx expo prebuild --clean --platform android` — generates clean native project with zero config plugin errors (and confirm `android/` remains gitignored).
- [ ] Smoke test: confirm app launches in dev build showing `AnimatedSplash` → `OnboardingScreen` with exact `staging` branding (`#0F214D`, `#5CC6FF`, `#EFEDCE`, `full-logo-white.png`).

---

## Phase Exit & Handoff

1. Summarize exact files changed, packages removed/upgraded/added, and every verification command result.
2. **STOP** and ask the user for approval before merging/committing or moving to **[Phase 1 — Openfort Auth & Recovery](./PHASE_1_OPENFORT_AUTH_AND_RECOVERY.md)**.
