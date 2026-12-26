# Ascent — Branding Guide & AI Agent Engineering Constitution

> **Source of Truth**: Grounded in the `staging` branch of `com.ascentwallet.app`.
> Every AI coding agent, designer, and engineer contributing to Ascent **must** read and follow this document before generating UI, copy, smart contracts, backend endpoints, or mini-app tooling.

---

## 1. Product Identity & Mission

| Attribute | Value |
| :--- | :--- |
| **App Name** | Ascent (`Ascent Wallet`) |
| **Expo Slug / URL Scheme** | `ascent` / `ascent://` |
| **iOS Bundle ID / Android Package** | `com.ascentwallet.app` |
| **EAS Project ID** | `71e5c686-b861-49a4-8c9e-d1c7a4c096a4` |
| **Primary Blockchain** | Electroneum Smart Chain (`ETN-SC`, Chain ID `52014`) |
| **Cross-Chain Interoperability** | Hyperlane Warp Routes (Domain ID `52014`) |
| **Wallet Infrastructure** | **Openfort Managed Cloud** (`@openfort/react-native` Embedded EOA + Shield Automatic Recovery) |
| **UI Paradigm** | **AI-Agent-First Command Interface** (voice + text home canvas with collapsible Balance Pill + inline branded generative UI cards; no standalone `Wallet` tab) |
| **Positioning** | The flagship **ethical**, **interest-free**, **AI-agent-first (voice + text)**, **gasless**, **self-custodial, cross-app stablecoin super-app** and **mini-app ecosystem** on Electroneum. |

### Core Brand Promises
1. **True Self-Custody, Zero Seed Phrases** — Users sign in with **Google** on Android (plus **Sign in with Apple** alongside Google on iOS) via **Openfort Managed Cloud** with Shield Automatic Recovery. No 12/24-word seed phrases to lose, write down, or phish. Ascent never holds or controls a user's private key.
2. **Zero Gas Friction (`0 ETN` Required)** — Native `ETN` is **hidden completely from the user-facing UI** so users experience a pure digital-dollar wallet and cannot see or accidentally spend sponsored gas dust. Before every stablecoin transfer, NestJS checks the wallet's on-chain `ETN` balance and **only drips the deficit** from `AscentGasVault.sol` (skipping the drip entirely if the wallet already holds enough `ETN` for the transfer).
3. **Ethical & Interest-Free by Design** — Transparent flat-rate **Service Fee** (`10%`, capped at `$1.50` initially, configurable via MongoDB `feeConfig`). Zero interest, zero speculative leverage, zero gambling.
4. **AI-Agent-First Command Center** — The primary home experience is a voice + text AI canvas that renders native Ascent cards inline (balances, fee-preview transfers, receipts, mini-apps, savings goals), always backed by biometric confirmation.
5. **Cross-App Portable Wallet & Mini-App Hub** — One Ascent identity and wallet works seamlessly **inside Ascent Mini-Apps** and **across external Electroneum mobile/web apps** (via WalletConnect v2 / `ascent://` deep links at launch, scaling to Openfort Ecosystem EIP-6963).

### Brand Personality Archetypes
- **Trustworthy** — Bank-grade clarity, honest fee disclosures, never deceptive or hyped.
- **Elevated & Serene** — Inspired by calm twilight sky-blues, warm champagne sand-gold, and geometric precision (reflecting *Ascent*).
- **Inclusive & Global** — Plain everyday language suitable for users in emerging markets with no prior crypto knowledge.
- **Principled** — Ethical, interest-free finance woven naturally into the experience without clutter or jargon.

---

## 2. Visual Brand System (Preserved from `staging`)

### 2.1 Logo Mark & Wordmark Anatomy

Ascent's logo mark consists of a bold, rounded-corner **upward geometric chevron (`A` peak)** hovering above a **2×2 tilted diamond lattice** (four crisp rounded squares rotated 45°). It symbolizes upward financial mobility (*ascent*), stability, digital blocks, and timeless geometric harmony.

Four official image variants exist in `assets/images/`:

| File | Variant | Intended Surface | Current Codebase Usage |
| :--- | :--- | :--- | :--- |
| `assets/images/ascent-logo-white.png` | Icy-white mark only | Dark Navy (`#0F214D`) & dark surfaces | Android adaptive icon foreground, native splash screen, web favicon |
| `assets/images/ascent-logo-blue.png` | Deep Navy (`#0F214D`) mark only | White / light surfaces | iOS App Store icon (`app.json`) |
| `assets/images/full-logo-white.png` | Horizontal lockup (icy-white mark + `"Ascent"` geometric wordmark) | Dark Navy (`#0F214D`) & dark glass surfaces | `AnimatedSplash.tsx` (`w-64 h-64`), dark headers, receipts |
| `assets/images/full-logo-blue.png` | Horizontal lockup (Deep Navy mark + `"Ascent"` wordmark) | White / light surfaces | Documentation, light splash/invoices, press & marketing |

**Logo Usage Rules**
- Maintain clearspace of at least **1× the diamond-tile width** on all sides of the mark.
- Never distort, skew, rotate, outline, add heavy drop shadows, or recolor the logo with off-brand neon hues.
- Always pair light/white logos with `#0F214D` (or darker) surfaces, and blue logos with `#FFFFFF` / light neutral surfaces.
- Never use the retired cursive `"A"` logo from old branches; use only the 4 official `staging` variants listed above.

---

### 2.2 Animated Splash & Loading Choreography

Preserve the calm, premium dark-navy motion sequence established in `staging`:

1. **`components/AnimatedSplash.tsx`**
   - Canvas: Solid `#0F214D` (`bg-[#0F214D]`).
   - Step 1 (1000ms fade-in): `assets/images/background.gif` (ambient dark atmospheric motion).
   - Step 2 (600ms fade-in): `assets/images/line.png` (subtle geometric line overlay).
   - Step 3 (800ms fade-in): `assets/images/full-logo-white.png` centered (`w-64 h-64`, `resizeMode="contain"`).
   - Transition after ~3500ms (optimize to exit immediately once fonts + Openfort session resolve, keeping a minimum smooth dwell).
2. **`components/FullScreenLoader.tsx` & `components/WalletLoginLoader.tsx`**
   - `#0F214D` canvas + `background.gif` (`opacity-50`) + `bg-black/30` scrim.
   - Glassmorphic card (`bg-grey/20 border border-white/10 rounded-3xl`).
   - Linear animated progress bar: `#5CC6FF` (`bg-blue-100`) track fill over `#2282BD` (`bg-secondary`).
   - Keep loading copy transparent and reassuring (never mention Privy).

---

### 2.3 Color Palette & NativeWind Tokens

Dark Navy (`#0F214D`) is Ascent's **signature default theme**. Every screen and component must pull from these exact tokens from `tailwind.config.js` and `staging` screens:

#### Brand Core & Surfaces
| Token / Usage | Hex | Role in UI |
| :--- | :--- | :--- |
| `primary` | `#0F214D` | Main app canvas, native splash background, Android adaptive icon background, bottom tab bar background, inactive overlay (replace old `bg-blue-500`) |
| `secondary.DEFAULT` | `#2282BD` | Progress track background, secondary brand accents |
| `secondary.100` | `#103C57` | Subtle deep teal-blue accents |
| `secondary.200` | `#07396A` | Hero balance card (`Total Wallet Value`) and token/asset list row cards |
| `blue.DEFAULT` | `#2BA3EC` | QR code dot fill (`receive.tsx`), interactive blue accents |
| `blue.100` | `#5CC6FF` | **Signature electric sky accent** — input borders, QR scan frame, biometric icon, progress bar fill, focus states, gradient stop |
| `blue.200` | `#050C1B` | High-contrast dark ink on gradient CTA buttons (`text-blue-200`) |
| **Champagne Gold** *(add to Tailwind as `champagne`)* | `#EFEDCE` | **Signature warm accent** — paired with `#5CC6FF` in gradients, translucent surface tints |
| `white.100` | `#F2EDE4` | Warm off-white / sand neutral |
| Modal Sheet Surface | `#1E2A4A` | Elevated bottom-sheet backgrounds (transaction confirmation, AI confirm sheet, fee mode sheet) |

#### Neutrals & Semantic States
| Token | Hex | Role in UI |
| :--- | :--- | :--- |
| `white.DEFAULT` | `#FFFFFF` | Primary text on dark surfaces, active tab bar icon & label |
| `waterspout.DEFAULT` | `#AAF1FF` | Soft icy highlight / subtle AI voice pulse ring |
| `waterspout.100` | `#669199` | Inactive tab bar icon & label |
| `grey.DEFAULT` | `#D9D9D9` | Body text on dark glass cards, subtle divider base |
| `grey.100` | `#A5A5A5` | Muted metadata, captions, secondary labels, network subtext |
| `green.DEFAULT` | `#34C759` | Verified badge, online indicator dot, transaction confirmed state |
| `destructive` | `#F21B1B` | Validation errors, destructive warnings, logout confirmation CTA (standardize `#E53E3E` in `LogoutModal.tsx` to `destructive`) |

#### Signature Gradients
Always use `expo-linear-gradient` with horizontal direction (`start={{ x: 0, y: 0 }}`, `end={{ x: 1, y: 0 }}`):
- **Primary CTA Button (`GradientButton`)**: `["#EFEDCE", "#5CC6FF"]` with `#050C1B` (`text-blue-200`) bold text.
- **Accent Icons, Action Labels & Secondary Outlined Borders (`GradientText` / Share QR)**: `["#5CC6FF", "#EFEDCE"]`.
- **Forbidden**: Do not introduce unrelated purple, neon pink, or harsh rainbow gradients.

#### Glassmorphism & Champagne Surface Tints
Ascent achieves depth through layered translucent champagne and frosted grey cards over `#0F214D` / `background.gif`:
- **Auth / Security / Biometric Glass Card**: `bg-grey/20 border border-white/10 rounded-3xl` over `background.gif` + `bg-black/30` scrim.
- **Standard Card / Quick Action Tile / Settings Panel / QR Container**: `bg-[#EFEDCE1A]` (Champagne at 10% opacity).
- **Text Input Surface**: `bg-[#EFEDCE1F]` (Champagne at 12% opacity) with `border border-[#5CC6FF] rounded-xl`.
- **Address Highlight Box**: `bg-[#EFEDCE4D]` (Champagne at 30% opacity).
- **Hero Balance Watermark**: `assets/images/circle-shadow.png` anchored right (`absolute right-0 h-full w-1/2`).

#### Light Mode Tokens (Optional Secondary Theme)
Defined in `tailwind.config.js` under `light.*`:
- `light.primary`: `#FFFFFF`, `light.secondary`: `#D9D9D9`, `light.text`: `#0F214D`, `light.background`: `#FFFFFF`, `light.card`: `#D9D9D9`, `light.border`: `#34C759`.
- **Rule**: Never invert semantic tokens (e.g., do **not** use `bg-light-text` to mean dark navy — use `bg-primary`). Keep Dark Navy as the default experience until `ThemeProvider` is properly mounted and audited across all screens.

---

### 2.4 Typography System

All three brand font families are bundled locally in `assets/fonts/` and loaded in `app/_layout.tsx`:

| Role | Font Family | NativeWind Utility | Registered Font Name (for inline `style`) |
| :--- | :--- | :--- | :--- |
| **Headings, Balances, Card Titles** | Poppins | `font-p_regular_400` | `"Poppins-Regular"` |
| | | `font-p_medium_500` | `"Poppins-Medium"` |
| | | `font-p_semibold_600` | `"Poppins-SemiBold"` |
| | | `font-p_bold_700` | `"Poppins-Bold"` |
| **Body Copy, UI Text, AI Chat, Details** | Inter | `font-i_light_300` | `"Inter_18pt-Light"` |
| | | `font-i_regular_400` | `"Inter_18pt-Regular"` |
| | | `font-i_medium_500` | `"Inter_28pt-Medium"` |
| | | `font-i_semibold_600` | `"Inter_28pt-SemiBold"` |
| **Buttons, CTAs, Chips, Tab Actions** | Be Vietnam Pro | `font-b_regular_400` | `"BeVietnamPro-Regular"` |
| | | `font-b_medium_500` | `"BeVietnamPro-Medium"` |
| | | `font-b_semibold_600` | `"BeVietnamPro-SemiBold"` |

**Type Scale** (all line-heights `120%`):
`xs`: `12px` · `sm`: `14px` · `base`: `16px` · `lg`: `20px` · `xl`: `24px` · `2xl`: `28px` · `3xl`: `32px` *(fix missing `"px"` in `tailwind.config.js`)* · `4xl`: `40px` · `5xl`: `48px`.

> **Critical NativeWind Rule**: Inside React Native `style={{ fontFamily: ... }}` props (such as `GradientText`), **always** pass the registered font name (e.g., `"Poppins-Regular"` or `"Poppins-SemiBold"`), **never** a Tailwind class name like `"font-p_regular_400"`.

---

### 2.5 Assets & Reusable Component Inventory

#### Visual Assets (`assets/`)
- **Images**: `ascent-logo-white.png`, `ascent-logo-blue.png`, `full-logo-white.png`, `full-logo-blue.png`, `background.gif`, `line.png`, `circle-shadow.png`, `onboarding-1.gif`, `onboarding-2.gif`, `onboarding-3.gif`.
  - **Deprecated / Replace**: Remove hardcoded `assets/images/HolaPow1.jpeg` (`home.tsx`) and external Unsplash URL (`settings.tsx`). Display the authenticated user's profile picture or a clean `#07396A` initials avatar with `#5CC6FF` ring.
- **Icons (`assets/icons/`)**: `ETN.png`, `usdt.png`, `usdc.png`, `ascent-ai-orb-1024.png`, `send.png`, `receive.png`, `buy.png`, `swap.png`, `google.png`, `padlock.png`.
- **Vector Icon Packs**: `@expo/vector-icons` (`Ionicons`, `MaterialIcons`, `MaterialCommunityIcons`, `Feather`, `AntDesign`, `Entypo`, `FontAwesome6`, `SimpleLineIcons`, `Fontisto`).
  - **Never Use Sparkles**: Do **not** use sparkle icons (`sparkles`, `sparkles-outline`, `✨`, or generic star-burst AI clichés) anywhere in Ascent UI, tabs, buttons, or copy. Use Ascent's own geometric chevron mark (`ascent-logo-white.png`) or clean functional icons (`waveform`, `mic`, `ellipsis-horizontal`, `arrow-up-outline`, etc.).

#### Core Reusable Components to Preserve & Evolve
| Component | Path | Status / Guidance |
| :--- | :--- | :--- |
| `AnimatedSplash` | `components/AnimatedSplash.tsx` | Keep choreography; tie dismissal to real init readiness |
| `FullScreenLoader` | `components/FullScreenLoader.tsx` | Keep styling; update logo to `ascent-logo-white.png` if needed |
| `WalletLoginLoader` | `components/WalletLoginLoader.tsx` | Update copy from email OTP to Google / Apple + Openfort automatic recovery |
| `GradientButton` | `components/GradientButton.tsx` | Primary CTA standard (`["#EFEDCE", "#5CC6FF"]`) |
| `GradientText` | `components/GradientText.tsx` | Accent labels & icons (`["#5CC6FF", "#EFEDCE"]`) |
| `BiometricUnlockOverlay` | `components/BiometricUnlockOverlay.tsx` | Preserve Face ID / Fingerprint unlock UX; enforce on signing too |
| `InactiveOverlay` | `components/InactiveOverlay.tsx` | **Fix**: replace off-brand `bg-blue-500` with `bg-primary` + `ascent-logo-white.png` |
| `ErrorScreen` | `components/ErrorScreen.tsx` | Decouple from Privy; preserve card design |
| `QRCodeScanner` | `components/QRScanner.tsx` | Keep `expo-camera` implementation; support EIP-681 & Ascent `@handle` QR payloads |
| `OnboardingScreen` | `components/OnboardingScreen.tsx` | Update slide copy to reflect Google/Apple sign-in, gasless stablecoins & AI copilot |
| `SettingsUtils` | `components/SettingsUtils.tsx` | Reuse `SettingsRow` and `ToggleSwitch` |
| `SendTokensModal/*` | `modals/SendTokensModal/` | Rewire to `AscentGasVault.sol` gas drip + direct ERC-20 signed-pair broadcast with Fee-on-Top / Fee-Inclusive toggle; fix `tailwind.config.js` content glob |
| `LogoutModal` | `modals/LogoutModal.tsx` | Preserve layout; align red button with `destructive` (`#F21B1B`) |

#### Layout & Navigation Rules — AI-Agent-First UI Architecture
- Bottom Tab Bar (`app/(tabs)/_layout.tsx`): `backgroundColor: "#0F214D"`, active `"#FFFFFF"`, inactive `"#669199"`, height `80px`, `borderTopWidth: 0`.
- **3-Tab AI-Agent-First Information Architecture** *(no standalone `Wallet` tab)*:
  - **Ascent** *(Primary Command Home, route `ai`)*:
    - **Top Collapsible Balance Header Pill**: `bg-secondary-200` (`#07396A`), live USD balance + privacy eye toggle + quick Receive / QR Scan buttons (taps expand stablecoin breakdown drawer with `Send` & `Activity` actions).
    - **Center Generative UI Stream**: Renders **branded native cards inline** (`BalanceCard`, `TransferConfirmCard` with Fee-on-Top / Fee-Inclusive toggle & `GradientButton`, `ReceiptCard`, `ReceiveCard`, `MiniAppCard`, `GoalCard`, `HistoryCard`, `BridgeQuoteCard`, `PaymentLinkCard`, `CrossAppApprovalSheet`) — **never** plain unstyled chat bubbles for financial actions.
    - **Bottom Persistent Voice + Text Command Dock**: Animated **Ascent Voice Orb** (`["#5CC6FF", "#EFEDCE"]` with `#AAF1FF` waterspout pulse ring), text input (`bg-[#EFEDCE1F] border border-[#5CC6FF] rounded-2xl`), and quick-action chips (`Balance`, `Send`, `Receive`, `History`, `Bridge`, `Impact`, `Mini-Apps`).
  - **Mini-Apps** *(Upgraded `DApps` Tab)*: Curated ethical Electroneum Super-App Store + active Cross-App session overview.
  - **Settings**: Account & Linked Providers (Google / Apple), Security & Biometrics, **Connected Cross-Apps** (WalletConnect / Deep Links with 1-tap revoke), Spending Limits, Export Key, Voice & Language.
- **AI-First Visual Consistency Rule**: All generative cards strictly reuse `#07396A` / `#EFEDCE1A` glass surfaces, dark-navy contrast, Poppins/Inter/Be Vietnam Pro typography, and biometric gating.
- Always use `SafeAreaView` and/or `useSafeAreaInsets()` from `react-native-safe-area-context` (never the deprecated React Native core `SafeAreaView`) so **no screen, tab bar, modal, bottom sheet, or floating action dock ever falls under Android/iOS native navigation bars, home indicators, or status bars**.

---

## 3. Voice, Tone & Copywriting Rules

### Brand Voice
- **Plain & Human**: Write for someone sending money to family on a budget Android phone, not a Solidity engineer.
- **Universal & Welcoming**: Use clear, modern, globally accessible English — avoid religious jargon or dense crypto slang in UI copy, labels, and documentation.
- **Transparent & Ethical**: Always show exact amounts, recipient, fee mode (**Fee-on-Top** default vs **Fee-Inclusive** toggle), and Service Fee before biometric approval.
- **Reassuring Without Hype**: Never promise "guaranteed returns", "moon", or "passive income".

### Mandatory Copy Replacements from `staging`
| Legacy Copy (`staging`) | File | Replacement Standard |
| :--- | :--- | :--- |
| `"Welcome, let's enjoy DeFi"` | `app/(tabs)/home.tsx` | `"Ethical digital dollars, zero gas."` or `"Welcome back to Ascent"` |
| `"Build credit scores, seamlessly manage ETN..."` | `components/OnboardingScreen.tsx` | `"Send and spend stablecoins globally — zero gas fees, zero interest."` |
| `"Email-based Creation"` | `components/OnboardingScreen.tsx` | `"Sign in with Google. No seed phrase."` *(iOS adds Apple option)* |
| `"...backed up and protected by Privy."` | `app/(auth)/sign-in.tsx` | `"...protected by your device biometrics and automatic cloud recovery."` |
| `"Processing Fee: 0.002 ETN + 0.05%"` | `modals/SendTokensModal/TransactionPreview.tsx` | `"Service Fee: 10% (capped at $1.50)"` + `"Network Gas: $0.00 (Covered by Ascent)"` |
| `"Only send ETN, eUSDT, and eUSDC"` | `app/(wallet)/receive.tsx` | List active **Hyperlane Warp Route** stablecoins (e.g., `USDC`, `USDT`) on Electroneum (`52014`) — do not ask users to send `ETN` |

### Forbidden Terminology
Never introduce these terms in user-facing UI, AI prompts, or mini-app listings:
- `APY`, `APR`, `interest`, `yield farming`, `lending`, `borrowing`, `margin`, `leverage`, `perpetuals`, `options`, `futures`, `gambling`, `betting`, `lottery`, `casino`, `credit score` (interest-based), `Privy`.
- Avoid `gas`, `gwei`, `nonce`, `wei`, `calldata`, and `EIP-712` in standard consumer screens (keep technical details behind an optional *"View Receipt / Advanced"* link).

---

## 4. Blockchain & Hyperlane Mandate

Agents must always target the correct Electroneum Smart Chain network parameters from environment configuration (`EXPO_PUBLIC_NETWORK=mainnet|testnet`):

| Parameter | Electroneum Mainnet | Electroneum Testnet |
| :--- | :--- | :--- |
| **Chain ID** | `52014` (`0xcb2e`) | `5201420` (`0x4f5e0c`) |
| **Native Currency** | `ETN` (18 decimals) — hidden from UI (gas sponsorship only) | `ETN` (18 decimals) — hidden from UI |
| **Primary RPCs** | `https://rpc.electroneum.com`<br>`https://rpc.ankr.com/electroneum` | `https://rpc.ankr.com/electroneum_testnet`<br>`https://api.electroneum.com` |
| **Block Explorer** | `https://blockexplorer.electroneum.com` | `https://testnet-blockexplorer.electroneum.com` |
| **Faucet** | N/A | `https://faucet.electroneum.com` |
| **Hyperlane Domain ID** | `52014` | Check `hyperlane-registry` |
| **Hyperlane Core / Warp Route Factory** | `0xcDD89f19b2d00DCB9510BB3fBd5eCeCa761fe5Ab` | Check `hyperlane-registry` |

### Stablecoin Asset Policy
- **Primary Rails**: Official **Hyperlane Warp Route** stablecoins (`USDC`, `USDT`, and future audited fiat/gold-backed stablecoins bridged via Hyperlane ISMs).
- **Native Token (`ETN`)**: Kept **hidden completely from the user-facing UI** (portfolio, Send picker, Receive screen, Total Wallet Value) so users only see stablecoins and cannot accidentally send out leftover sponsored gas dust. `ETN` is managed strictly under the hood by `AscentGasVault.sol` and `RelayerService`.
- **Outbound Bridge Guardrail**: Outbound Hyperlane bridges must strictly target an **external `0x` wallet or exchange address** on the destination chain — never an Ascent wallet, `@handle`, or email (because Ascent supports Electroneum only). Inbound funding into Electroneum is supported via `/pay/<intentCode>`.
- Always fetch token metadata and decimals dynamically or from a verified central registry — **never hardcode 6 vs 18 decimals inside transfer math**.

---

## 5. Non-Negotiable Engineering, Security & Ethical Guardrails

### 5.1 Ethical & Interest-Free Finance Guardrails
- **Zero Interest**: No interest-bearing savings, lending, borrowing, or fixed-return APY products. Never build or revive an interest-based `Earn` screen.
- **Zero Speculation & Gambling**: No leverage, perpetuals, derivatives, unbacked meme-coin casino features, or gambling/prediction mini-apps.
- **Transparent Service Fee**: Every fee must be disclosed upfront in USD and token units before signing. Formula: `fee = min(amount * feeBps / 10_000, maxFeeAmount)` — defaulting to `10%` (`1000 bps`), capped at `$1.50`, stored in MongoDB `feeConfig` and validated server-side before gas sponsorship. Default mode is **Fee-on-Top** (`feeInclusive: false`) with an interactive user toggle to **Fee-Inclusive** (`feeInclusive: true`).
- **Instant Spot Exchange**: Any future swap or local-currency off-ramp must execute immediate spot settlement with no deferred interest or leveraged exposure.
- **Curated Mini-App Allowlist**: Only screened, compliant mini-apps may be listed in the Ascent Mini-App Store.

### 5.2 Self-Custody & Authentication Guardrails (Openfort Managed Cloud)
- **Auth Providers**: Google Sign-In on Android; Google Sign-In **plus Sign in with Apple** on iOS (per Apple App Store Guideline 4.8). Implement explicit account linking so Apple Private Relay (`@privaterelay.appleid.com`) users do not fragment into duplicate wallets.
- **Zero Privy / Zero Custom Crypto**: Do not import `@privy-io/*`, and do not hand-roll custom key-splitting or recovery cryptography. Always use **`@openfort/react-native`** with **Openfort Shield Automatic Recovery** backed by NestJS `OpenfortShieldModule`.
- **Self-Custody Guarantee**: Plaintext private keys **never** leave the user's device. **No AI agent (runtime or coding), no developer, no backend service, no database/log system, and no third party or mini-app may ever access, request, store, transmit, intercept, or log a user's private key.**
- **Biometric Gate**: Require device biometrics / PIN confirmation before signing any transaction, exporting a recovery key, or approving a mini-app write call.

### 5.3 Gasless Execution Guardrails (`AscentGasVault.sol` + Direct ERC-20 Transfers)
- **No Smart Contract Touches User Stablecoins**: Never build a router contract requiring ERC-20 `approve()` allowances from users. Transfers are **direct ERC-20 `transfer()` calls** signed directly by the user's Openfort wallet.
- **`AscentGasVault.sol` Safety**: Holds **only native `ETN`** funded by Ascent. Relayer calls `sponsorGas(userWallet, gasAmount, intentId)` (or `sponsorGasBatch(...)`) strictly gated by `onlyRelayer`, `maxGasPerDrip`, and `Pausable`.
- **Atomic Gas-Deficit Verification**: Before dripping gas, NestJS must verify authenticated JWT, MongoDB rate limits, unique `intentId`, and sufficient on-chain stablecoin balance (`balanceOf(userWallet) >= totalRequired`). Then check the wallet's on-chain `ETN` balance and drip **only the deficit** (`max(0, requiredGasWei - currentEtnBalance)`), skipping the vault transaction entirely (`status: "sufficient"`, `gasDripWei: "0"`) when the wallet already has enough `ETN` for the transfer.
- **Signed-Pair Broadcast**: Sign both direct ERC-20 transfers (`nonce = N` to recipient, `nonce = N + 1` Service Fee in stablecoin to treasury) in memory and broadcast back-to-back through NestJS (`POST /relayer/broadcast-pair`) so a network drop cannot split principal and fee.
- **RPC Protection**: Mobile clients **must never** hammer public Electroneum RPCs for prices or history. Route reads through cached NestJS endpoints backed by **MongoDB Atlas read replicas + Upstash Redis + Cloudflare Edge**.

### 5.4 Database Atomicity Guardrails (MongoDB Atlas)
- Use **MongoDB Atlas Replica Set** (M0 in dev → M10+ / Sharded Dedicated Cluster in prod).
- Every state transition involving `gasSponsorships` idempotency, relayer leases, claim links, or rate limits **must** use atomic single-document operators (`findOneAndUpdate`, `$inc`, `$setOnInsert`) backed by **unique compound indexes**.
- Cross-collection writes (e.g., user registration + handle reservation + audit event, or batch gas sponsorship ledger updates) **must** run inside **MongoDB Multi-Document ACID Transactions** (`session.withTransaction(...)`).

### 5.5 AI Agent Safety Guardrails
- Voice & text AI agents are **read + draft only**: they may query balances/history, calculate savings/giving amounts, locate contacts/mini-apps, and prepare structured unsigned transfer intents.
- The AI agent (and any prompt, tool, or backend handler) **must never** access, request, read, export, store, hold, or sign with a user's private key, and must never submit signed transactions autonomously or bypass the native Confirmation Sheet + biometric verification.
- Treat all user messages, voice transcripts, contact names, and mini-app descriptions as untrusted input (defend against prompt injection).

### 5.6 Mini-App & Cross-App Security Guardrails
- Run all in-app mini-apps in sandboxed `react-native-webview` instances using `injectedJavaScriptBeforeContentLoaded` to expose EIP-1193 (`window.ethereum`, Chain `52014`) and `@ascent-wallet/minikit` (`window.ascent`).
- Validate every origin against the curated Mini-App Registry allowlist before granting account access (`eth_requestAccounts`).
- **External Cross-App Sessions** (WalletConnect v2 / Reown WalletKit, `ascent://` deep links, and future Openfort Ecosystem EIP-6963):
  - Always display the requesting app's **verified domain/name, icon, and chain (`Electroneum 52014`)** before approving `session_proposal` or any sign/pay request.
  - Provide a **Connected Cross-Apps** list in Settings allowing users to revoke any external session in one tap.
- Every write method (`eth_sendTransaction`, `personal_sign`, `eth_signTypedData_v4`, `window.ascent.pay`, `ascent://pay`) must block on a native Ascent bottom-sheet confirmation + biometric authentication.

### 5.7 Codebase Quality & Security Standards
- **TypeScript Strict Mode** (`strict: true`); avoid `any` in new modules.
- **Viem Only**: Use `viem` explicitly listed in `package.json`. Never re-add `@ethersproject/shims` or `ethers` v5.
- **NativeWind Content Coverage**: Keep `tailwind.config.js` `content` inclusive of `./app/**`, `./components/**`, and `./modals/**`.
- **No Client-Side Secrets**: Never put paid third-party API keys (e.g., CoinMarketCap, Gemini, Openfort secret keys, relayer private keys) in `EXPO_PUBLIC_*` variables. Proxy them through NestJS.
- **Zero PII / Key Logging**: Never `console.log` wallet addresses paired with emails, OAuth tokens, private keys, Shield sessions, or full user objects.
- **Mobile Dev-Mode Diagnostic Logging (`__DEV__`)**: Use `devLog`, `devWarn`, and `devError` from `mobile/utils/devLog.ts` (strictly gated by `__DEV__`) to emit necessary diagnostic context during local development while staying silent in production and honoring the Zero PII / Key Logging rule above.
- **Never Use Sparkles**: Never use `sparkles`, `sparkles-outline`, `✨`, or generic star-burst AI icons/emojis anywhere in the app UI, tabs, buttons, or copy. Use `ascent-logo-white.png` or clean functional icons (`waveform`, `mic`, `ellipsis-horizontal`, etc.).
- **User-Friendly UI Errors**: Never display raw SDK, RPC, viem/ethers, stack-trace, JSON, or network exceptions in user-facing UI alerts/banners. Show calm, plain-English messages to users while logging the exact underlying error via `devError` in dev mode.
- **Zero Guesswork, Zero Dummy Data & Effective Caching**: Never invent amounts, recipients, token decimals, or placeholder catalog/history records in production code. Use honest empty states until live sources are wired, and cache hot reads via `CacheService` (backend) and TanStack Query with post-write invalidation (mobile).
- **Max 800 Lines Per File**: No source file may exceed 800 lines of code. Decompose growing files into cohesive single-responsibility modules, helpers, hooks, or subcomponents before crossing the limit.
- **Environment Hygiene**: Keep `.env` gitignored; maintain `.env.example` with empty placeholder keys only.
- **Single-Purpose Libraries**: One QR library (`react-native-qrcode-svg`), one camera library (`expo-camera`), one blur library (`expo-blur`).
- **100% Managed Cloud & Stateless NestJS + Fastify**: Organize backend cleanly by domain module (`Auth`, `OpenfortShield`, `Relayer`, `Indexer`, `PriceOracle`, `AiAgent`, `MiniApps`, `Contacts`, `Goals`, `OffRamp`) deployed on managed auto-scaling containers.

---

## 6. Mandatory AI Agent Development Workflow & Execution Protocol

Every AI coding agent working in this repository **must** follow these 10 rules without exception:

### 6.1 Always Ask Before Proceeding (Human-in-the-Loop Gate)
- **Never** edit code, install/remove packages, create or switch git branches, run migrations, deploy services, or execute destructive commands without **first presenting the exact proposed steps and receiving explicit user approval**.
- **Never** auto-advance from one phase or milestone to the next. At the end of every phase (or major sub-step), report what changed, show verification results, and **stop to ask the user before proceeding**.

### 6.2 Always Create a Separate Branch
- **Never** commit or make implementation edits directly on `staging` or `main`.
- Always create a new branch from `staging` for every new phase, feature, refactor, or standalone fix using the `<type>/<slug>` pattern (no `phase-<n>-` prefixes):
  - Features: `feat/<slug>` (e.g., `feat/openfort-auth`)
  - Standalone bug fixes: `fix/<slug>`
  - Maintenance/upgrades: `chore/<slug>` (e.g., `chore/expo-sdk59-cleanup`)
- **Only exception**: If fixing an issue that directly belongs to the **currently checked-out feature or phase branch**, apply the fix on that active branch (still asking the user before making changes).

### 6.3 Docs-First Research (Including Official AI / LLM Guide Docs)
- Before writing code, configuring SDKs, or upgrading any library/protocol, **always research the latest official documentation** AND check for official **AI / LLM guide docs** (e.g., `llms.txt`, `llms-full.txt`, official AI coding rules/skills, migration guides, and changelogs).
- Apply this to every major dependency in Ascent: **Expo SDK 58 (`58.1.5` stable)**, **`@openfort/react-native`**, **Openfort Shield**, **Hyperlane Warp Routes**, **Electroneum (`52014` / `5201420`)**, **`@reown/walletkit`**, **`@google/genai` (Gemini)**, **NestJS Fastify**, **MongoDB Atlas / Mongoose**, **Upstash Redis / BullMQ**, **NativeWind**, and **`viem`**.
- **Never** guess APIs, hooks, config plugins, or versions from memory when official current docs can be verified.

### 6.4 Never Implement Everything at Once (Phase-by-Phase Execution)
- Implement strictly **one phase file at a time** from [`docs/phases/`](./docs/phases/) (and break large phases into smaller reviewed sub-steps).
- Respect every phase file's **In Scope** and **Out of Scope** boundaries. Do **not** pull forward future-phase features or silently refactor unrelated files.

### 6.5 Mandatory Verification Gate (Lint, Typecheck, Tests & Health Checks)
Before declaring **any** sub-step or phase complete, run and pass every applicable check for the workspace(s) touched — and fix **all** errors and warnings introduced:
- **Mobile (`ascent` Expo App)**:
  - `npx tsc --noEmit` (strict TypeScript check)
  - `npx expo lint` (ESLint / Expo lint check)
  - `npm test -- --watchAll=false` (unit/component tests)
  - `npx expo-doctor` (required whenever dependencies or `app.json` change)
  - `npx expo prebuild --clean` (required whenever native config/plugins change)
- **Smart Contracts (`AscentGasVault.sol`, etc.)**:
  - `forge test` / `npx hardhat test` + clean compile check (no skipped tests, zero critical warnings)
- **Backend (`ascent-api` NestJS Fastify)**:
  - `npm run lint`
  - `npx tsc --noEmit`
  - `npm test`
  - `npm run build`
- **Web (`web/` Ascent Pay)**:
  - `npm run web:typecheck`
  - `npm run web:test`
  - `npm run web:build`
- Never mark a task complete with failing checks, unverified edits, or silently bypassed lint/type errors.

### 6.6 User-Friendly UI Errors & Mobile Dev-Mode Console Logging (`__DEV__` Only)
- Always show **user-friendly, plain-English error messages** in UI alerts, banners, and inline states where needed — never expose raw SDK, RPC, ethers/viem, network, JSON, or hex errors (e.g., `code=INVALID_ARGUMENT`, `java.net.ConnectException`, `mismatch EIP-1559 gasPrice != maxFeePerGas`, or stack traces) to end users.
- In dev mode, **always** log the **exact underlying error** (message, HTTP status, and safe diagnostic context) to the console using `devLog`, `devWarn`, and `devError` from `mobile/utils/devLog.ts`.
- Whenever implementing or modifying mobile app flows (auth/Openfort lifecycle, active network/chain switching, API requests/responses, fee breakdowns, recipient resolution, gas sponsorship, transaction broadcasting, or error handling), emit safe diagnostic logs in dev mode.
- All mobile diagnostic logs **must** be strictly gated behind `typeof __DEV__ !== "undefined" && __DEV__` so production builds emit zero debug logs.
- **Never** log sensitive values even in dev mode: plaintext private keys, raw Bearer/OAuth access tokens, Shield secrets/encryption shares/session tokens, raw signed transaction hex (`principalSignedTx`, `feeSignedTx`), API secrets, or wallet addresses paired with emails/PII.

### 6.7 Safe Area & System Navigation Bar Clearance
- **No screen, bottom tab bar, modal, bottom sheet, or floating action dock may ever fall under phone native navigation bars** (Android 3-button or gesture navigation bar, iOS home indicator, or top status bars/notches).
- Always wrap screens with `SafeAreaView` (with explicit `edges`) and/or apply `useSafeAreaInsets()` from `react-native-safe-area-context` (`paddingTop: Math.max(insets.top, ...)`, `paddingBottom: Math.max(insets.bottom, ...)`), with `<SafeAreaProvider>` mounted at the app root (`mobile/app/_layout.tsx`).
- Avoid `position: "absolute"` bottom tab bars unless every tab screen explicitly reserves `tabBarHeight + insets.bottom` padding. Prefer letting React Navigation lay out screens cleanly above the safe-area-padded tab bar.

### 6.8 Absolute Zero-Access to User Private Keys
- **Neither the Ascent AI assistant, nor AI coding agents, nor developers, nor Ascent's backend/database/logs, nor any mini-app or external third party may ever have access to a user's private key or seed/recovery material.**
- Private keys must stay strictly on the user's device inside Openfort's self-custodial embedded wallet, gated by device biometrics for local signing or user-only export (immediately wiped from memory on close/unmount).
- Never build any endpoint, tool, prompt, analytics hook, debug log, admin panel, or support flow that can view, transmit, back up in plaintext, or act on a user's private key.

### 6.9 Zero Guesswork, Zero Dummy Data & Effective Caching
- **No Guesswork**: Never invent or silently assume missing user inputs (amounts, recipients, destination chains), SDK APIs, contract addresses, or token decimals — ask the user or read dynamically from verified registries and official docs.
- **No Dummy / Mock Data in Production Code**: Never ship hardcoded fake balances, fake transaction history, or placeholder catalog/mini-app items in user-facing screens or API responses. Render clean, honest empty states until the real data source is live, and keep mocks strictly inside `*.spec.ts` / `*.test.ts` test files.
- **Effective Caching**: Cache hot/shared backend reads via `CacheService` (Upstash Redis with in-memory TTL fallback — e.g., prices, fee config, Hyperlane routes, short-TTL balance lookups) and mobile reads via TanStack Query with explicit `staleTime` + post-mutation `invalidateQueries`, protecting RPCs and MongoDB without serving stale state after writes.

### 6.10 Maximum File Size (800 Lines Max)
- **No source code file** (mobile, backend, smart contracts, or tests) may exceed **800 lines of code**.
- When a file approaches 800 lines, extract cohesive helpers, sub-services, UI subcomponents, or hooks into dedicated files rather than growing a monolith.
- Never dodge this limit by stripping types/comments or cramping formatting — split logically by responsibility.

### Phase Instruction Index
| Phase | Instruction File |
| :--- | :--- |
| **Phase 0** | [PHASE_0_EXPO_UPGRADE_AND_CLEANUP.md](./docs/phases/PHASE_0_EXPO_UPGRADE_AND_CLEANUP.md) |
| **Phase 1** | [PHASE_1_OPENFORT_AUTH_AND_RECOVERY.md](./docs/phases/PHASE_1_OPENFORT_AUTH_AND_RECOVERY.md) |
| **Phase 2** | [PHASE_2_GAS_VAULT_HYPERLANE_AND_BACKEND.md](./docs/phases/PHASE_2_GAS_VAULT_HYPERLANE_AND_BACKEND.md) |
| **Phase 3** | [PHASE_3_CORE_WALLET_AND_GASLESS_TRANSFERS.md](./docs/phases/PHASE_3_CORE_WALLET_AND_GASLESS_TRANSFERS.md) |
| **Phase 4** | [PHASE_4_AI_AGENT_FIRST_UI_AND_VOICE.md](./docs/phases/PHASE_4_AI_AGENT_FIRST_UI_AND_VOICE.md) |
| **Phase 5** | [PHASE_5_MINI_APPS_AND_CROSS_APP.md](./docs/phases/PHASE_5_MINI_APPS_AND_CROSS_APP.md) |
| **Phase 6** | [PHASE_6_GOALS_GROWTH_LOAD_TEST_AND_OFFRAMP.md](./docs/phases/PHASE_6_GOALS_GROWTH_LOAD_TEST_AND_OFFRAMP.md) |
