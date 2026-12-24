# Ascent Revamp Plan — Architecture, Scaling & Product Roadmap

> **Baseline Audited**: `staging` branch (`com.devbigeazi.ascent`, Expo SDK 53 / React Native 0.79.2).
> **Companion Document**: See [AGENTS.md](./AGENTS.md) for the preserved brand guide, design tokens, universal copy rules, and engineering guardrails.
> **Target Date Context**: December 2026 (Latest stable Expo SDK on npm `latest`: **SDK 58 `58.1.5`**; SDK 59 `59.0.7` is currently on `next`).

### Confirmed Architectural Decisions
| Decision | Locked Choice |
| :--- | :--- |
| **Wallet Infrastructure** | **Openfort Managed Cloud** (`@openfort/react-native` **Embedded EOA** + **Shield Automatic Recovery** — battle-tested, zero custom crypto, `$0` for non-transacting users) |
| **UI Paradigm** | **AI-Agent-First Command Interface** (voice + text home canvas with inline branded generative UI cards + classic `Wallet` tab) |
| **Cross-App Portability** | **2-Tier Cross-App**: Launch `$0` via **WalletConnect v2 (`@reown/walletkit`)** + `ascent://` deep links + In-App `@ascent-wallet/minikit`; optional Scale upgrade to **Openfort Ecosystem (`@openfort/ecosystem-js`, EIP-6963)** |
| **Authentication & iOS** | Google Sign-In on Android; **Google Sign-In + Sign in with Apple** on iOS (App Store Guideline 4.8 compliant) |
| **Token Visibility** | Keep native **`ETN`** visible alongside **Hyperlane Warp Route** stablecoins (`USDC`, `USDT`) — users never need ETN to send stablecoins |
| **Gasless Transfer Model** | **`AscentGasVault.sol`** (funded ONLY with native `ETN`) drips exact max gas to the user's wallet → user's Openfort wallet executes **direct ERC-20 `transfer()` signed-pair broadcast** (zero smart contract touching user stablecoins!) |
| **Fee Model & UX** | **`10%` Service Fee, capped at `$1.50`** (paid in stablecoin, configurable in MongoDB `feeConfig`); **Fee-on-Top default** with interactive user **toggle to Fee-Inclusive** |
| **Database** | **MongoDB Atlas Replica Set** with atomic single-document operators & multi-document ACID transactions (`session.withTransaction`) |
| **Infrastructure** | **100% Managed Cloud** (zero self-hosting): NestJS + Fastify on managed auto-scaling containers, MongoDB Atlas, Upstash Redis, Cloudflare, Ankr managed RPC, Gemini Flash API |
| **Scale Target** | Built from Day 1 for **millions of concurrent users** at launch without any architectural rewrite |
| **Ethics & Positioning** | Universal, plain-English **ethical & interest-free** design (no interest/lending/yield, no leverage/derivatives, no gambling, curated mini-apps) |

---

## 1. `staging` Codebase Audit & Existing Technical Debt

### What `staging` Already Does Well (Preserve & Build On)
- **Polished Brand Assets**: Four official logo variants (`ascent-logo-{white,blue}.png`, `full-logo-{white,blue}.png`), ambient splash choreography (`AnimatedSplash.tsx`), glassmorphic card language, and bundled Poppins / Inter / Be Vietnam Pro fonts.
- **Real Wallet Foundations**: Biometric app lock (`BiometricUnlockOverlay.tsx`, `useAppStateLock.ts`), `expo-camera` QR scanner (`QRScanner.tsx`), Receive QR with PNG share (`receive.tsx`), React Query balance caching (`useTokenBalances.ts`), and multi-step `SendTokensModal` UX.
- **Mainnet Targeting**: `config/config.ts` and `constants/blockchain.ts` already reference Electroneum mainnet (`viem/chains` `electroneum`, Chain ID `52014`) with multicall enabled.

### Concrete Bugs & Technical Debt to Fix

| # | Area | Exact Issue Found in `staging` | Fix |
| :- | :--- | :--- | :--- |
| 1 | **Missing Dependency** | `viem` is imported across `config/config.ts`, `constants/blockchain.ts`, `hooks/useTokenTransfer.ts`, `hooks/useGasEstimation.ts`, and `utils/tokenBalanceUtils.ts` — **not listed in `package.json`** (only resolved transitively through Privy). | Add `viem` explicitly to `dependencies` before removing Privy. |
| 2 | **Broken Fee Math & ETN Requirement** | `hooks/useTokenTransfer.ts` mixes 6-decimal ERC-20 `amountBigInt` with 18-decimal ETN `flatFee`, collects fees in ETN instead of stablecoin, fires two unlinked client txs, and forces users to already hold ETN. | Replace with `AscentGasVault.sol` gas drip + direct ERC-20 signed-pair broadcast collecting the `10%` / `$1.50` Service Fee **in the stablecoin** (Section 5). |
| 3 | **Client-Side API Key Leak** | `utils/tokenBalanceUtils.ts` calls CoinMarketCap Pro directly from the client using `EXPO_PUBLIC_COINMARKETCAP_API` (extractable from APK/IPA). | Proxy price fetching through NestJS `PriceOracleModule` using CoinGecko / DefiLlama feeds cached in Upstash Redis. |
| 4 | **Broken Theme System** | `hooks/useThemeStyles.ts` references undeclared `darkMode` (missing `const { darkMode } = useTheme()`). `ThemeProvider` is never mounted in `app/_layout.tsx`. | Fix hook & wrap root layout with `ThemeProvider` (defaulting to Dark Navy `#0F214D`). |
| 5 | **Tailwind Config Bugs** | `tailwind.config.js` omits `./modals/**/*.{js,jsx,ts,tsx}` from `content` (breaks modal classes) and sets `"3xl": ["32", "120%"]` (missing `"px"`). | Add `./modals/**/*.{js,jsx,ts,tsx}` and change `"32"` to `"32px"`. |
| 6 | **UI & Style Bugs** | `home.tsx` line 210 renders `$ $ 0.00` when balance is `0`; `TransactionPreview.tsx` line 117 has invalid class `font-p-font-i_regular_400_500`; `SendTokensModal.tsx` forgets to pass `walletAddress` to `TransactionPreview`; `home.tsx` & `sign-in.tsx` pass Tailwind names (`"font-p_regular_400"`) to inline `fontFamily`; `sign-in.tsx` Welcome copy button has no `onPress` handler; `receive.tsx` uses `bg-light-text` for dark navy; `InactiveOverlay.tsx` uses off-brand `bg-blue-500`. | Fix all during Phase 0 / Phase 3 cleanup; use real registered font names and semantic tokens. |
| 7 | **Hardcoded Avatars & Legacy Copy** | `home.tsx` uses `HolaPow1.jpeg`; `settings.tsx` uses a hardcoded Unsplash photo; `home.tsx` says `"Welcome, let's enjoy DeFi"`; `OnboardingScreen.tsx` says `"Build credit scores"`; `sign-in.tsx` biometric modal mentions Privy. | Replace avatars with user profile image / initials avatar; apply [AGENTS.md](./AGENTS.md) copy replacements. |
| 8 | **PII Logging & `Earn` Tab Conflict** | `app/(tabs)/earn.tsx` dumps full user/Google/wallet objects to `console.log`, and the `"Earn"` tab implies yield/interest. | Remove logs immediately; replace `Earn` with **Goals & Giving** (zero-interest savings envelopes + 2.5% giving calculator). |
| 9 | **Duplicate / Bloated Packages** | 3 QR libs (`react-native-qrcode-svg`, `react-qr-code`, `rn-qr-generator`), 2 camera libs (`expo-camera`, `react-native-vision-camera`), 2 blur libs (`expo-blur`, `@react-native-community/blur`), and `prettier-plugin-tailwindcss` inside `dependencies`. | Keep only `react-native-qrcode-svg`, `expo-camera`, `expo-blur`; move prettier plugin to `devDependencies`. |
| 10 | **Deprecated `SafeAreaView` & Stub Screens** | `receive.tsx`, `swap.tsx`, `token-transactions.tsx`, `native-token-transactions.tsx` import `SafeAreaView` from `react-native` instead of `react-native-safe-area-context`. Five screens (`swap`, `dapps`, `earn`, `token-transactions`, `native-token-transactions`) are empty stubs. | Migrate imports to `react-native-safe-area-context`; implement screens in Phases 3–6. |
| 11 | **Partial Native Folder** | Only `android/` is committed (stale SDK 53 output) with no `ios/` directory. | Switch to Expo **Continuous Native Generation (CNG)**. |

---

## 2. Expo SDK & Package Upgrade Plan (SDK 53 → Latest Stable SDK 58)

**Target Release**: **Expo SDK 58 (`58.1.5` stable)** — includes **React Native `0.88.2`**, **React `19.3.0`**, **Reanimated `4.7.1`** (+ `react-native-worklets`), **TypeScript `~6.0.3`**, and **Jest `~30.5.2`**. *(SDK 59 `59.0.7` is currently `next`/preview; optional upgrade later once stable.)*

### Upgrade Procedure (Clean CNG Migration)
1. **Create a safety branch** from `staging` (e.g., `git checkout -b chore/sdk-59-upgrade`).
2. **Adopt Continuous Native Generation (CNG)**:
   - Remove the stale `android/` directory and add `/android` and `/ios` to `.gitignore`.
   - Keep `app.json` (and config plugins) as the single source of truth for permissions, splash, icons, and bundle IDs.
3. **Strip Privy & Redundant Packages** (before upgrading to avoid resolver deadlocks):
   - Uninstall: `@privy-io/expo`, `@privy-io/expo-native-extensions`, `@ethersproject/shims`, `react-qr-code`, `rn-qr-generator`, `react-native-vision-camera`, `@react-native-community/blur`.
   - Move `prettier-plugin-tailwindcss` to `devDependencies`.
   - Keep `expo-apple-authentication` for iOS Sign in with Apple (Guideline 4.8).
4. **Upgrade Expo Core & Align Dependencies**:
   ```bash
   npx expo install expo@latest --fix
   npx expo install viem @openfort/react-native
   npx expo-doctor
   ```
5. **NativeWind Compatibility Gate (v4 vs v5)**:
   - **Verified on SDK 58**: **NativeWind v4** (`nativewind@^4.1.23` + `tailwindcss@^3.4.17`) resolves cleanly with Expo SDK 58 / RN `0.88.2` + Reanimated 4 + Viem (`npx expo export -p android --clear` and `npx expo prebuild --clean --platform android` both passed).
   - **Optional Future Upgrade**: Migrate to **NativeWind v5** (`nativewind@5.x` + `react-native-css` + **Tailwind CSS v4**) in a separate branch later if desired:
     - Add `postcss.config.mjs` with `@tailwindcss/postcss`.
     - Remove `nativewind/babel` from `babel.config.js`.
     - Replace `global.css` directives with `@import "tailwindcss/theme.css" layer(theme);` + `@import "nativewind/theme";`.
     - Move `tailwind.config.js` color/font tokens into CSS `@theme` variables.
6. **Clean Up `metro.config.js`**:
   - Remove `@privy-io/`, `zustand@4`, and `jose` overrides. Keep `react-native-get-random-values` loaded first in `entrypoint.js` (required by Openfort + `viem`).
7. **Regenerate Native Projects & Verify Dev Build**:
   ```bash
   npx expo prebuild --clean
   eas build --profile development --platform android   # or npx expo run:android
   ```
   *(Openfort, Google Sign-In, and Apple Sign-In require **Expo Development Builds** — Expo Go cannot execute native crypto modules.)*

### Package Change Summary

| Action | Packages |
| :--- | :--- |
| **Remove** | `@privy-io/expo`, `@privy-io/expo-native-extensions`, `@ethersproject/shims`, `react-qr-code`, `rn-qr-generator`, `react-native-vision-camera`, `@react-native-community/blur` |
| **Upgrade (`--fix`)** | `expo` (`^58.1.5`), `expo-router`, `expo-apple-authentication`, `expo-application`, `expo-camera`, `expo-blur`, `expo-secure-store`, `expo-local-authentication`, `expo-crypto`, `expo-font`, `expo-linear-gradient`, `expo-splash-screen`, `expo-sqlite`, `expo-clipboard`, `expo-sharing`, `expo-web-browser`, `expo-dev-client`, `expo-constants`, `expo-linking`, `react` (`19.3.0`), `react-native` (`0.88.2`), `react-native-reanimated` (`4.7.1`), `react-native-worklets`, `react-native-safe-area-context`, `react-native-screens`, `react-native-svg`, `react-native-webview`, `react-native-pager-view`, `react-native-view-shot`, `react-native-get-random-values`, `typescript` (`~6.0.3`) |
| **Move to `devDependencies`** | `prettier-plugin-tailwindcss` |
| **Add (Wallet, Cross-App & Core)** | `@openfort/react-native`, `viem` (explicit!), `zustand`, `zod`, `@reown/walletkit` (WalletConnect v2 Cross-App), `expo-haptics` |
| **Add (AI Voice & On-Device)** | `expo-speech` (TTS), `expo-speech-recognition` (on-device STT), optional `expo-audio` *(future optional `expo-ai` on SDK 59+ stable)* |

---

## 3. Managed Wallet Infrastructure: Openfort vs Web3Auth (Selected: Openfort)

### Why **Openfort Managed Cloud** Won for Ascent

| Dimension | **Openfort (Managed Cloud)** ✅ | Web3Auth / MetaMask Embedded Wallets |
| :--- | :--- | :--- |
| **Billing Model** | **Per Operation** (wallet creation, signing, broadcast). Logins & reads cost **`$0`**. | **Per Monthly Active Wallet (MAW)** — every user who opens the app is billed. |
| **Free Tier** | `$0/mo` — **2,000 ops/mo** | `$0/mo` — **1,000 MAWs/mo** |
| **Paid Scaling** | Growth `$99/mo` (25k ops, `$0.008/op`) → Pro `$249/mo` (100k ops, `$0.006/op`) → Scale `$599/mo` (500k ops, `$0.004/op`) | Growth `$69/mo` (3k MAWs, `~$0.045/MAW`) → Scale `$399/mo` (10k MAWs, `~$0.040/MAW`) |
| **Cost on Viral Consumer Launch** *(100k open app, 5k send)* | **`~$99/mo`** (95k browsing users cost **`$0`**!) | **`~$4,000/mo`** every month |
| **Custom Ascent Branding** | **Headless / 100% custom UI on all tiers** | Whitelabel UI paywalled on paid tiers |
| **Cross-Device Social Recovery** | **Yes — Shield Automatic Recovery** (seamless via NestJS endpoint) | Yes (zero backend endpoint needed) |
| **Electroneum (`52014`) Support** | Native via custom EVM chain config | Native via custom `chainConfig` |
| **Lock-In & Security** | Audited open-source signer core, key export supported | Consensys / MetaMask MPC pedigree, higher vendor lock-in |

### Openfort Managed Cloud + Automatic Recovery Flow

```text
   Android: Google Sign-In    |    iOS: Google Sign-In OR Sign in with Apple
                              │
                              ▼
                  @openfort/react-native SDK
                              │
       ┌──────────────────────┴──────────────────────┐
       ▼                                             ▼
  First-Time User                           New Device / Reinstall
  • Openfort creates non-custodial          • User signs in with Google/Apple
    wallet silently (no seed phrase)        • NestJS OpenfortShieldModule
  • NestJS binds user in MongoDB              validates JWT → returns short-lived
    `users` collection                        Shield encryption session
  • Prompts Face ID / Fingerprint           • Openfort reconstructs exact same
    setup & saves wallet address              wallet automatically in background
```

### Electroneum (`52014` / `5201420`) Smart Account + Bundler/Paymaster Status
- **Verified Finding**: Openfort operates managed ERC-4337 Bundler + Paymaster endpoints (`https://api.openfort.io/rpc/{chainId}`) across 40+ mainstream EVM networks, but **Electroneum Mainnet (`52014`) and Testnet (`5201420`) are not on Openfort's default indexed managed AA chain list**.
- **What Works Immediately on Electroneum**: Openfort **Embedded EOAs (`AccountTypeEnum.EOA`)** are 100% chain-agnostic and work on Electroneum out of the box using custom RPC mapping (`rpcUrls: { 52014: "https://rpc.electroneum.com" }`).
- **Confirmed Strategy**: Launch with **Openfort Embedded EOA + `AscentGasVault.sol` + signed-pair broadcast**. Confirm directly with Openfort support/dashboard whether they can add Electroneum to their managed bundler; if they do later, upgrading to Smart Accounts + `wallet_sendCalls` batching becomes a clean optional Phase 7 optimization.

### Mandatory Openfort Implementation Details
1. **State Machine Handling**: Always observe `useEmbeddedEthereumWallet` states (`NONE` → `UNAUTHENTICATED` → `EMBEDDED_SIGNER_NOT_CONFIGURED` → `CREATING_ACCOUNT` → `READY`) before enabling Send/Sign buttons to prevent premature signing errors.
2. **Apple Private Relay ("Hide My Email") Protection**: On iOS, Apple Sign-In can generate a `@privaterelay.appleid.com` proxy email. Provide an in-app **Link Accounts** option in Settings so a user who signs in with Google and later Apple doesn't accidentally spawn a second disconnected wallet.
3. **Biometrics & Account-Takeover Defense**: Require device biometrics / PIN before every signing operation, export-key request, or mini-app write; enforce configurable daily spending limits and a **24-hour cooldown** on high-value sends (`>$50`) from a newly recovered device.
4. **Zero Self-Hosting**: 100% handled by Openfort Managed Cloud. NestJS only hosts the lightweight authenticated Shield session endpoint (`OpenfortShieldModule` — ~15 lines of code).

---

## 4. Hyperlane Stablecoin Architecture on Electroneum

### Verified Network & Hyperlane Configuration
- **Electroneum Mainnet**: Chain ID `52014` (`0xcb2e`), Hyperlane Domain `52014`.
- **Hyperlane Core / Warp Route Factory on Electroneum**: `0xcDD89f19b2d00DCB9510BB3fBd5eCeCa761fe5Ab`.
- **Electroneum Testnet**: Chain ID `5201420` (`0x4f5e0c`).
- **Managed RPCs**: `https://rpc.electroneum.com` + **Ankr** managed RPC (`https://rpc.ankr.com/electroneum` / upgraded managed endpoint at scale).

### Migration from Legacy Wrapped Tokens
- **Pre-Phase 2 Verification**: Pull latest Electroneum entries from [`hyperlane-xyz/hyperlane-registry`](https://github.com/hyperlane-xyz/hyperlane-registry) to confirm official Hyperlane Warp Route `USDC` and `USDT` contract addresses on Electroneum (`52014`) and verify their ISM configuration and decimals.
- **No `ERC-2612 permit()` Requirement**: Because Ascent uses `AscentGasVault.sol` gas drip + direct ERC-20 `transfer()` calls, **100% of Hyperlane and standard ERC-20 tokens work out of the box** regardless of whether they implement `permit()`.
- **Token Registry (`constants/tokens.ts`)**:
  - Keep native **`ETN`** visible (users still never need ETN to send stablecoins).
  - Make **Hyperlane Warp Route stablecoins** (`USDC`, `USDT`) the primary default send/receive rails.
  - Mark `staging` addresses `eUSDT` (`0xD70B...0d87`) and `eUSDC` (`0x74d6...6e51`) as `legacy: true` (read-only balance view for existing holders).

### "Deposit From Any Chain" (Hyperlane Cross-Chain Onboarding)
Users fund their Ascent wallet by bridging `USDC`/`USDT` from **Base, Arbitrum, Polygon, Ethereum, BSC, or Optimism** directly to their Electroneum `0x` address via Hyperlane Warp Routes.

---

## 5. Gasless Transfer Architecture (`AscentGasVault.sol` → Direct ERC-20 Transfers)

**Key Principle**: **No smart contract ever handles, approves, or routes users' stablecoins.** Every user's tokens stay directly in their Openfort wallet and move via standard ERC-20 `transfer()` calls.

### What Is Sent to `AscentGasVault.sol`?

1. **Pre-Funding (by Ascent, not users)**:
   - Ascent deposits **only native `ETN`** into `AscentGasVault.sol` (e.g., `$5–$20` worth of `ETN` to launch; topped up periodically from Service Fee revenue). The vault **never holds user stablecoins**.
2. **Per-Transfer Gas Drip Call (`sponsorGas`)** sent by the NestJS Relayer right before every transfer:
   - **`userWallet` (`address`)**: The user's Openfort wallet address about to send stablecoins.
   - **`gasAmount` (`uint256`, in wei of `ETN`)**: Exact estimated max ETN gas needed for 2 direct ERC-20 `transfer()` calls (`~160,000 gas × currentGasPrice × 1.2 safety buffer` ≈ `~0.004 ETN`, fractions of a cent). **Always sent without checking or relying on the user's existing ETN balance.**
   - **`intentId` (`bytes32`)**: Unique MongoDB sponsorship ID preventing duplicate drips and tying the on-chain `GasSponsored` event to the audit log.

### Complete End-to-End Transfer Flow

```text
  [Mobile App (Openfort)]       [NestJS + BullMQ Relayer]       [Electroneum SC (52014)]
            │                               │                              │
  1. User taps Confirm                      │                              │
     (Send $10 USDC, Fee=$1.00)             │                              │
     POST /relayer/sponsor-gas ────────────►│                              │
            │                        2. Validate JWT, rate limit,          │
            │                           feeConfig & on-chain USDC          │
            │                           balance >= totalRequired.          │
            │                           Atomic MongoDB insert              │
            │                           (`gasSponsorships` unique intentId)│
            │                               ├─────────────────────────────►│
            │                               │ 3. AscentGasVault.sponsorGas │
            │                               │    (userWallet, gasAmount,   │
            │                               │     intentId)                │
            │                               │    → drips tiny ETN (~$0.0001│
            │◄──────────────────────────────┴──────────────────────────────┤
            │  4. Returned: { nonce, gasTxHash, serverGasPrice }           │
            │                                                              │
  5. Openfort signs 2 direct                                               │
     ERC-20 transfers locally:                                             │
     • Tx 1 (nonce N):   USDC.transfer(recipient, principal)               │
     • Tx 2 (nonce N+1): USDC.transfer(treasury, serviceFee)               │
     POST /relayer/broadcast-pair ─────────►│                              │
            │                        6. Broadcast Tx 1 & Tx 2 back-to-back ┼─► Same block!
            │◄──────────────────────────────┴──────────────────────────────┤
  7. Instant receipt (txHash, recipientGets, serviceFee, Gas: $0.00)
```

### Core Solidity Specification (`AscentGasVault.sol`)

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

// Uses OpenZeppelin Ownable2Step (multisig), ReentrancyGuard, Pausable
contract AscentGasVault {
    mapping(address => bool) public isRelayer;          // Multi-relayer EOA pool
    mapping(bytes32 => bool) public processedIntents;   // Idempotency guard
    uint256 public maxGasPerDrip;                       // Hard per-tx ETN safety cap

    event GasSponsored(address indexed user, uint256 amount, bytes32 indexed intentId);

    // Holds ONLY native ETN funded by Ascent
    receive() external payable {}

    function sponsorGas(
        address payable userWallet,
        uint256 gasAmount,
        bytes32 intentId
    ) external onlyRelayer whenNotPaused nonReentrant {
        require(!processedIntents[intentId], "Already sponsored");
        require(gasAmount <= maxGasPerDrip, "Exceeds max drip cap");
        processedIntents[intentId] = true;
        (bool ok, ) = userWallet.call{value: gasAmount}("");
        require(ok, "ETN transfer failed");
        emit GasSponsored(userWallet, gasAmount, intentId);
    }

    // sponsorGasBatch(...) for high-concurrency launch bursts (20–50 drips in 1 tx)
    // withdraw(amount) / setMaxGasPerDrip(cap) / setRelayer(addr, bool) — owner/multisig only
}
```

### Fee UX: Fee-on-Top Default + Interactive Toggle
Both modes charge **`min(amount * 10%, $1.50)` in the stablecoin being sent** (configurable dynamically via MongoDB `feeConfig` with zero contract redeployment):
- **Fee-on-Top (`feeInclusive: false` — Default)**: User enters `$10.00` → Recipient gets **`$10.00`** → Sender sends `$11.00` (`$10.00` to recipient + `$1.00` Service Fee to treasury).
- **Fee-Inclusive (`feeInclusive: true` — Toggle Option)**: User taps toggle (or presses **Max**) → Sender sends `$10.00` total → Recipient gets **`$9.00`** (`$1.00` Service Fee to treasury).
- **Cap Example**: Sending `$50.00` incurs only **`$1.50`** Service Fee (never `$5.00`).
- **Why Signed-Pair Broadcast Matters**: Signing both transactions locally and handing the raw pair to NestJS guarantees that even if the user's phone drops offline mid-send, both Tx 1 and Tx 2 still land atomically back-to-back. NestJS never sees private keys.

### Anti-Abuse & Relayer Economics
- Because NestJS verifies the user actually holds enough **stablecoin balance** (`balanceOf >= principal + fee`) before dripping `<$0.0001` of ETN, empty/bot accounts cannot drain the vault.
- Electroneum gas is fractions of a cent — a `$5` ETN vault deposit funds **tens of thousands of transfers**, and a single `$0.10–$1.50` Service Fee replenishes hundreds to thousands of future gas drips.

---

## 6. MongoDB Atlas Schema & Atomic Execution Design

Ascent uses **MongoDB Atlas Replica Set** (M0 free in dev → M10+ auto-scaling → Sharded Dedicated Cluster at multi-million scale) for fast document reads, flexible mini-app manifests, TTL pruning, and strict **atomic execution**.

### Atomicity Patterns
- **Hot Path (Ultra-High Concurrency)**: Single-document atomic operations (`findOneAndUpdate` with conditions, `$inc`, `$setOnInsert`) backed by **unique compound indexes** — zero lock contention across 100+ serverless API instances.
- **Cross-Collection Integrity**: **MongoDB Multi-Document ACID Transactions** (`session.withTransaction(...)`) with retryable writes (`retryWrites=true&w=majority`) for:
  - User onboarding + unique `@handle` reservation + security event logging.
  - Batch gas sponsorship ledger updates + push notification outbox inserts.
  - Claim-link escrow creation / redemption / refund transitions.

### Core Collections & Indexes

| Collection | Key Fields | Critical Atomic Indexes |
| :--- | :--- | :--- |
| `users` | `openfortPlayerId`, `googleSub`, `appleSub`, `email`, `handle`, `walletAddress`, `dailyLimitUsd`, `recoveryCooldownUntil` | Unique: `openfortPlayerId`, `walletAddress`, `handle`, `googleSub` (sparse), `appleSub` (sparse) |
| `feeConfig` | `tokenSymbol`, `tokenAddress`, `feeBps` (`1000`), `maxFeeAmount` (`1_500_000`), `active`, `updatedBy`, `updatedAt` | Unique: `tokenAddress` (cached in Redis 60s) |
| `gasSponsorships` | `intentId`, `userId`, `userWallet`, `token`, `principalAmount`, `feeAmount`, `feeInclusive`, `gasAmountWei`, `status` (`DRIPPING`/`DRIPPED`/`PAIR_BROADCAST`/`CONFIRMED`/`FAILED`), `gasTxHash`, `principalTxHash`, `feeTxHash`, `createdAt` | Unique: **`intentId`**; Rate-limit: `{ userId: 1, createdAt: -1 }` |
| `relayerWallets` | `address`, `currentNonce`, `etnBalance`, `leaseOwner`, `leaseExpiresAt`, `status` | Atomic lease via `findOneAndUpdate({ status: 'IDLE', leaseExpiresAt: { $lt: now } }, { $set: { leaseOwner, leaseExpiresAt }, $inc: { currentNonce: 1 } })` |
| `transactions` | `txHash`, `logIndex`, `token`, `fromAddress`, `toAddress`, `amount`, `fee`, `blockNumber`, `timestamp` | Unique: `{ txHash: 1, logIndex: 1 }`; Query: `{ fromAddress: 1, timestamp: -1 }`, `{ toAddress: 1, timestamp: -1 }` |
| `claimLinks` | `linkId`, `senderAddress`, `recipientEmailHash`, `amount`, `token`, `status` (`PENDING`/`CLAIMED`/`REFUNDED`), `expiresAt` | Unique: `linkId`; atomic conditional status flip |
| `miniApps` | `appId`, `name`, `origin`, `manifestUrl`, `categories`, `reviewStatus` (`APPROVED`/`PENDING`/`REJECTED`), `revenueShareBps` | Unique: `appId`, `origin`; Index: `{ reviewStatus: 1, categories: 1 }` |
| `crossAppSessions` | `sessionId`, `userId`, `topic`, `appName`, `appOrigin`, `appIcon`, `chainId`, `status` (`ACTIVE`/`REVOKED`), `lastActiveAt` | Unique: `sessionId`; Index: `{ userId: 1, status: 1 }` |
| `goals` | `userId`, `title`, `targetUsd`, `allocatedAmount`, `category` | Index: `{ userId: 1 }` |
| `aiSessions` / `securityEvents` | `userId`, `messages`, `eventType`, `ipHash`, `createdAt` | **TTL index** (auto-expire after 30–90 days) |

---

## 7. High-Concurrency Managed Cloud Architecture (Scaling to Millions at Launch)

**100% Managed Cloud** — zero servers to patch, zero nodes to babysit, auto-scales elastically from dev traffic to **1M+ concurrent users**:

```text
  [1M+ Mobile Clients (Openfort Signing + On-Device Voice)]
                                 │
                                 ▼
              [Cloudflare Edge CDN / WAF / DDoS / Rate Limit]
               (Caches token prices, mini-app catalog, static)
                                 │
                                 ▼
   [Managed Auto-Scaling Containers: Google Cloud Run / Fly.io / Railway]
            (1 → 100+ Stateless NestJS + Fastify instances)
            │                    │                    │
            ▼                    ▼                    ▼
     [Upstash Redis]     [MongoDB Atlas]       [BullMQ Relayer Pool]
     • Rate limits       • Replica Set /       • 20–100 funded EOAs
     • Price cache         Sharded by userId   • sponsorGasBatch()
     • Fee config cache  • Read Replicas       • Signed-pair broadcast
     • Hot balances      • ACID Transactions          │
                                                      ▼
                                       [Managed Electroneum RPC Pool]
                                       • Ankr Managed/Enterprise RPC
                                       • rpc.electroneum.com failover
                                                      │
                                                      ▼
                                       [Indexer Worker (Cloud Run Job)]
                                       • Streams confirmed blocks →
                                         writes `transactions` to Atlas
```

### 5 Launch-Day Reliability Rules
1. **NestJS with Fastify Adapter (`@nestjs/platform-fastify`)** — Handles ~2–3× more req/s per CPU core than Express; stateless containers auto-scale instantly on managed cloud.
2. **Never Let 1M Phones Poll Public Electroneum RPC Directly** — The managed Indexer Worker streams confirmed events into MongoDB Atlas. Mobile clients read prices, history, and mini-apps from **Cloudflare Edge + Upstash Redis + MongoDB Atlas Read Replicas**.
3. **Multi-Relayer Wallet Pool + `sponsorGasBatch()`** — Leasing from **20–100 relayer EOAs** atomically via MongoDB/Redis and batching gas drips prevents sequential-nonce bottlenecks at viral scale.
4. **MongoDB Atlas Sharding Ready on Day 1** — Shard `users`, `gasSponsorships`, and `transactions` on hashed `walletAddress`/`userId` as traffic climbs; TTL indexes keep hot working sets in RAM.
5. **Pre-Launch Checklist**: Run **`k6`** synthetic load tests on staging (50k–100k concurrent bursts), upgrade **Ankr / Openfort / Gemini** plan quotas before marketing push, and pre-fund `AscentGasVault.sol` with low-ETN Discord/Telegram alerts.

---

## 8. AI-Agent-First UI & Voice/Text Architecture

Ascent's UI shifts from a passive balance dashboard to a **calm, AI-Agent-First Command Interface** — while strictly keeping `staging`'s preserved brand identity (`#0F214D` canvas, `#07396A` / `#EFEDCE1A` glass cards, `["#5CC6FF", "#EFEDCE"]` gradients, Poppins / Inter / Be Vietnam Pro typography).

### New 4-Tab Information Architecture
| Tab | Role | Key Elements |
| :--- | :--- | :--- |
| **`AI` *(Primary Home)*** | Voice + text command center | Collapsible compact **Balance Header Pill** (`#07396A`, live USD + privacy eye + Scan/Receive) → **Generative Inline Card Stream** → Persistent bottom **Voice Orb + Text Command Dock** (`Send`, `Receive`, `Bridge`, `Scan`, `Goals` quick chips) |
| **`Wallet`** | Classic full portfolio | Hero balance card (`circle-shadow.png`), Hyperlane `USDC`/`USDT` + `ETN` list, Send/Receive/Bridge/Swap, Live History, and zero-interest **Savings Goals & Giving** (replaces `Earn`) |
| **`Mini-Apps`** | Super-App Store | Curated ethical Electroneum mini-apps + active Cross-App sessions badge |
| **`Settings`** | Identity & controls | Google/Apple Account Linking, Biometrics, **Connected Cross-Apps** (1-tap revoke), Spending Limits, Export Key, Voice & Language |

### Branded Generative UI Cards (Rendered Inline in AI Stream)
Never render plain text walls for financial actions — the AI responds with typed JSON intents that map to native Ascent cards:
- **`BalanceCard`** — Compact total USD + `USDC`/`USDT`/`ETN` breakdown.
- **`TransferConfirmCard`** — Recipient, amount, **Fee-on-Top default ↔ Fee-Inclusive toggle**, `Service Fee`, `Gas: $0.00`, and `GradientButton` biometric confirm.
- **`ReceiptCard`** — Confirmed tx summary with PNG share & explorer link.
- **`MiniAppCard`** — Instant 1-tap launcher for a matched verified mini-app.
- **`GoalCard`** — Progress card for zero-interest savings envelopes / 2.5% annual giving estimate.
- **`CrossAppApprovalSheet`** — Native modal for WalletConnect / `ascent://` / MiniKit connection & signing requests.

### Voice Orb States & Haptics
- **Idle**: Soft navy-tinted orb with `["#5CC6FF", "#EFEDCE"]` ring (`expo-haptics` light tick on tap).
- **Listening**: Smooth `#AAF1FF` waterspout radial pulse synced to mic level.
- **Thinking**: Subtle rotating gradient arc.
- **Speaking / Card Ready**: Calm pulse + crisp inline card slide-in.

### Dual-Mode Managed Stack

| Phase | Voice Layer | LLM / Reasoning Layer | Cost Profile |
| :--- | :--- | :--- | :--- |
| **Phase 4A (MVP — Launch Ready)** | On-device Speech-to-Text (`expo-speech-recognition`) + On-device TTS (`expo-speech`) | NestJS `AiAgentModule` → **Google Gemini 2.5 Flash / Flash-Lite** (managed API, Redis rate limits) *(optional future `expo-ai` on SDK 59+ stable)* | **`$0` voice** + minimal token cost |
| **Phase 4B (Real-Time Voice Upgrade)** | Direct WebSocket/WebRTC audio streaming | **Gemini Live API** via NestJS ephemeral token broker (interruptible, natural multilingual voice) | Pay-as-you-go (~`$0.005` in / `$0.018` out per min) |

### Structured Tool-Calling Surface
- **Read-Only Tools**: `getBalances()`, `getTransactionHistory({ limit, token })`, `resolveContactOrHandle({ query })`, `calculateAnnualGiving({ basis })`, `searchMiniApps({ category, query })`, `explainFinanceTopic({ topic })`.
- **Write-Preparation Tools (NEVER auto-execute!)**: `prepareStablecoinTransfer({ recipient, amount, token, feeMode, memo })`, `prepareHyperlaneBridge({ sourceChain, token, amount })`, `prepareCharityDonation({ charityId, amount, token })`.
  - Always returns an **unsigned preview card** showing exact Fee-on-Top / Fee-Inclusive breakdown. Tapping **Confirm & Send** triggers the native confirmation sheet + **Face ID / Fingerprint**.

### AI Security Rules
- Gemini API keys live **strictly on NestJS** (never inside the mobile app).
- Upstash Redis token-bucket rate limits prevent abuse or runaway costs.
- Server-side validation of addresses, token allowlist, and amount bounds neutralizes prompt injection.

---

## 9. Mini-App Ecosystem & Cross-App Portability

Evolve `app/(tabs)/dapps.tsx` into **Mini-Apps** AND turn Ascent into a **Cross-App Portable Wallet** usable across the entire Electroneum ecosystem.

### 2-Tier Cross-App Architecture

| Tier | Cost | How External Apps Connect to Ascent | Best For |
| :--- | :--- | :--- | :--- |
| **Tier 1: Launch Day** | **`$0` extra** | 1. **In-App Mini-Apps** (`react-native-webview` + EIP-1193 + `@ascent-wallet/minikit`)<br>2. **WalletConnect v2 (`@reown/walletkit`)** for external web & mobile dApps<br>3. **`ascent://` Universal / Deep Links** (`ascent://connect`, `ascent://pay`, `ascent://sign`) | Immediate Cross-App support across **mobile & web** on Electroneum (`52014`) with zero vendor paywall |
| **Tier 2: Scale Stage** | **Openfort Scale (`$599/mo`+)** | **Openfort Ecosystem SDK (`@openfort/ecosystem-js`, EIP-6963)** | Embedded browser login popup on partner web apps without requiring the mobile app installed first |

### In-App Runtime Architecture
- Sandboxed `react-native-webview` with `injectedJavaScriptBeforeContentLoaded` exposing:
  1. **Standard EIP-1193 (`window.ethereum`)**: Chain locked to Electroneum (`52014`); read calls proxy cleanly; writes (`eth_sendTransaction`, `personal_sign`, `eth_signTypedData_v4`) block on native biometric bottom sheets.
  2. **`@ascent-wallet/minikit` (`window.ascent`)**:
     - `ascent.pay({ to, amount, token, memo, feeInclusive })` — Runs the exact same native **`AscentGasVault` gas drip + direct ERC-20 signed-pair checkout** (`0 ETN` required!).
     - `ascent.getUser()` — Returns `@handle` and public wallet address (never email unless permitted).
     - `ascent.haptics(type)` & `ascent.share(payload)`.
- **Zero Hosting Cost for Ascent**: Third-party builders host web mini-apps anywhere (Vercel, Cloudflare Pages, IPFS) and submit a signed **`ascent-miniapp.json`** manifest to NestJS `MiniAppsModule`.
- **Cross-App Session Management**: Every WalletConnect / deep-link session is persisted in MongoDB `crossAppSessions` and viewable/revocable in one tap from Settings → **Connected Cross-Apps**.
- **Ethical Screening**: Automated contract checks + manual review checklist (no interest lending, no leverage/derivatives, no gambling, transparent pricing).

---

## 10. NestJS Backend & 3-Stage 100% Managed Cloud Budget

### Modular NestJS + Fastify Architecture (`ascent-api`)
```text
src/
├── auth/              # Google + Apple token verification, stateless JWTs
├── openfort-shield/   # Authenticated Shield encryption session endpoint (~15 lines)
├── relayer/           # AscentGasVault drip pool, BullMQ batching, broadcast-pair
├── indexer/           # Managed Cloud Run Job streaming Electroneum blocks → Atlas
├── price-oracle/      # CoinGecko/DefiLlama cache in Upstash Redis (replaces CMC key)
├── ai-agent/          # Gemini Flash orchestration, tool-calling, Gemini Live broker
├── mini-apps/         # Curated registry, manifest verification, search/categories
├── contacts/          # @handle registry, email-to-address lookup, atomic claim links
├── goals/             # Zero-interest savings goals & optional 2.5% annual giving tracker
├── off-ramp/          # Future adapter layer for licensed local-currency widgets & P2P
└── notifications/     # Expo Push + security alerts (new-device login, tx receipts)
```

### 3-Stage 100% Managed Cloud Cost Plan

| Stage | Target Scale | Managed Cloud Services | Est. Monthly Cost |
| :--- | :--- | :--- | :--- |
| **Stage 1: Dev & Soft Launch** | **0 – 1k–10k users** | **MongoDB Atlas M0** (Free Replica Set), **Upstash Redis** (Free), **Cloud Run / Fly.io** (Free allowance), **Cloudflare Free**, **Openfort Free** (2k ops), **Expo Free**, **Gemini Flash Free**, `$5` ETN vault seed | **`$0 – $5 / month`** |
| **Stage 2: Early Growth** | **10k – 100k users** | **MongoDB Atlas M10** Replica Set, **Openfort Growth/Pro** (`$99–$249/mo`), auto-scaled Cloud Run instances, Upstash Pay-As-You-Go, **Ankr** managed RPC, Gemini Flash pay-as-you-go | **`~$170 – $400 / month`** *(self-funded by fees)* |
| **Stage 3: Viral Launch** | **1M+ concurrent users** | **MongoDB Atlas Sharded Dedicated Cluster** + Read Replicas, **Cloud Run 50–100+ instances**, **Upstash Redis Pro/Cluster**, **Openfort Scale / Enterprise**, **Ankr Enterprise Electroneum RPC**, Cloudflare Pro/Business, funded `AscentGasVault` | **Elastic / Revenue-funded** *(zero self-hosting, zero rewrite)* |

*(At `$0.10–$1.50` Service Fee per stablecoin transfer vs `~$0.008–$0.016` Openfort op cost and `<$0.0001` ETN gas, unit economics remain strongly profitable at every stage.)*

---

## 11. Future Local Currency Swap / Off-Ramp Architecture

Phase-gated behind `OffRampModule` and `app/(wallet)/swap.tsx` so Ascent carries **zero money-transmitter licensing burden** at launch:

1. **Track A — Licensed Non-Custodial Aggregators (Recommended First)**:
   - Integrate fiat on/off-ramp partners strong across Africa & emerging markets: **Yellow Card**, **Paycrest**, **Fonbnk**, plus global fallbacks **Transak** / **MoonPay**.
2. **Track B — Instant Spot P2P Escrow Mini-App**:
   - Non-custodial smart contract escrow built **as a flagship Ascent Mini-App** supporting immediate spot stablecoin ↔ local currency trades with merchant verification, dispute arbitration, and zero interest.

---

## 12. Ethical Finance Matrix & 10 Researched Feature Suggestions

### Ethical Compliance & Product Cleanliness Matrix

| Component | Legacy Risk (`staging`) | Revamped Standard |
| :--- | :--- | :--- |
| **`Earn` Tab** | Implies interest / yield | Replace with **Goals & Giving** (zero-interest savings envelopes + optional 2.5% annual giving calculator) |
| **Transfer Fee** | Ambiguous ETN `"Processing Fee"` | Rename to **Service Fee**, paid in stablecoin, Fee-on-Top default + Fee-Inclusive toggle (`10%`, capped at `$1.50`) |
| **Onboarding Copy** | `"Build credit scores"` / `"enjoy DeFi"` | Plain, ethical digital-dollar messaging |
| **Tokens** | Unclear legacy wrapped assets | Keep `ETN` visible; prioritize Hyperlane Warp Routes; support audited fiat/gold-backed stablecoins |
| **Mini-Apps (`DApps`)** | Unrestricted web3 browsing risk | Curated allowlist with automated contract checks + ethical review checklist |

### 10 High-Impact Feature Suggestions
1. **Send to Email / `@handle` with Viral Claim Escrow Links** — Send stablecoins to any email even before the recipient installs Ascent; atomic MongoDB + escrow smart contract releases funds when they sign in (refundable if unclaimed).
2. **Zero-Interest Savings Goals ("Savings Pots")** — Self-custodial labeled envelopes (e.g., *Travel*, *Family Support*, *Emergency*, *Education*) replacing the old `Earn` tab.
3. **Optional 2.5% Annual Charity Calculator & 1-Tap Verified Giving** — Tracks annual savings anniversaries, compares against gold/silver threshold values, and lets users donate gaslessly in one tap.
4. **Multilingual Voice-First AI** — Voice commands in English, Arabic, Urdu, Indonesian, Hausa, Yoruba, Swahili, French, and Spanish.
5. **Merchant Zero-Hardware POS QR & Invoice Mini-App** — Dynamic QR invoices in local currency / USD; customers pay gaslessly with ~5s Electroneum settlement.
6. **Cross-Chain "Deposit From Any Chain" via Hyperlane** — One guided bridge pulling USDC/USDT from Base, Arbitrum, Polygon, Ethereum, or BSC into Ascent.
7. **Split Bills & Recurring Family Remittance Templates** — Voice-driven: *"Split $40 equally between @alex and @sara"* or 1-tap monthly family transfer cards.
8. **Asset Verification Badges & Contract Risk Scanner** — Clear badges (`Verified`, `Standard`, `Legacy`) on every token and mini-app.
9. **New-Device 24h Security Cooldown & Biometric Spending Caps** — Protects users even if their Google/Apple account is compromised.
10. **Shareable Branded Receipts & Offline-Friendly QR Pay** — Clean PNG receipts (`full-logo-white.png` / `full-logo-blue.png`) ready for WhatsApp/Telegram sharing after every transfer.

---

## 13. Phased Execution Roadmap & Step-by-Step Instructions

> **Mandatory Execution Rules** (see [AGENTS.md Section 6](./AGENTS.md#6-mandatory-ai-agent-development-workflow--execution-protocol)):
> 1. **Always ask the user before proceeding** to any branch creation, edit, install, or next phase.
> 2. **Always work on a separate branch** from `staging` (except fixes belonging to the active feature/phase branch).
> 3. **Always research latest official docs + AI guide docs (`llms.txt` / migration guides)** before writing code.
> 4. **Never implement everything at once** — complete strictly **one phase file at a time**.
> 5. **Always pass lint, typecheck, tests, and health checks** before closing any step or phase.

| Phase | Step-by-Step File | Scope Summary | Verification Gate |
| :--- | :--- | :--- | :--- |
| **Phase 0** | [PHASE_0_EXPO_UPGRADE_AND_CLEANUP.md](./docs/phases/PHASE_0_EXPO_UPGRADE_AND_CLEANUP.md) | CNG reset, strip Privy & duplicates, add `viem`, upgrade to **Expo SDK 58**, fix `staging` bugs & copy. | `expo-doctor`, `tsc --noEmit`, `expo lint`, `npm test`, `prebuild --clean` pass. |
| **Phase 1** | [PHASE_1_OPENFORT_AUTH_AND_RECOVERY.md](./docs/phases/PHASE_1_OPENFORT_AUTH_AND_RECOVERY.md) | `@openfort/react-native` EOA, Google + iOS Apple Sign-In (Private Relay linking), NestJS `OpenfortShieldModule` + Atlas `users`. | Full new-user signup + uninstall/reinstall recovery test; lint/typecheck/tests pass. |
| **Phase 2** | [PHASE_2_GAS_VAULT_HYPERLANE_AND_BACKEND.md](./docs/phases/PHASE_2_GAS_VAULT_HYPERLANE_AND_BACKEND.md) | Verify Electroneum Hyperlane Warp Routes, deploy `AscentGasVault.sol`, stand up NestJS Fastify (`Relayer`, `Indexer`, `PriceOracle`, `feeConfig`) on Managed Cloud + Atlas + Redis. | Contract tests, atomic `intentId` concurrency test, `0 ETN` testnet drip test; backend & contract checks pass. |
| **Phase 3** | [PHASE_3_CORE_WALLET_AND_GASLESS_TRANSFERS.md](./docs/phases/PHASE_3_CORE_WALLET_AND_GASLESS_TRANSFERS.md) | Direct ERC-20 signed-pair send (`Fee-on-Top` default + toggle, `Gas: $0.00`), keep `ETN` visible, live history, `receive.tsx`, `@handle` contacts & PNG receipts. | End-to-end `0 ETN` transfer both fee modes; mobile lint/typecheck/tests pass. |
| **Phase 4** | [PHASE_4_AI_AGENT_FIRST_UI_AND_VOICE.md](./docs/phases/PHASE_4_AI_AGENT_FIRST_UI_AND_VOICE.md) | NestJS `AiAgentModule` (Gemini 2.5 Flash + Redis limits), **AI-Agent-First Command Canvas** (Balance Pill + Inline Cards + Voice Orb + Text Dock), classic `Wallet` tab. | Voice/text prompt drafts card, requires biometric tap, never auto-signs; checks pass. |
| **Phase 5** | [PHASE_5_MINI_APPS_AND_CROSS_APP.md](./docs/phases/PHASE_5_MINI_APPS_AND_CROSS_APP.md) | `@ascent-wallet/minikit` + sandboxed WebView, **WalletConnect v2 (`@reown/walletkit`)** + `ascent://` deep links, `crossAppSessions` revoke UI, 2–3 starter mini-apps. | In-app mini-app + external WalletConnect/deep-link app connect, pay gaslessly, revoke; checks pass. |
| **Phase 6** | [PHASE_6_GOALS_GROWTH_LOAD_TEST_AND_OFFRAMP.md](./docs/phases/PHASE_6_GOALS_GROWTH_LOAD_TEST_AND_OFFRAMP.md) | **Goals & Giving** (replaces `Earn`), atomic Email Claim Links, `k6` launch load test, quota upgrades, phase-gated `OffRampModule` / `swap.tsx`. | Double-claim race test, `k6` burst test, full repo lint/typecheck/test/build pass. |
