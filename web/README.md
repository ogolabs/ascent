# Ascent Pay Web (`/pay/<intentCode>`)

Standalone **Vite 6 + React 19 + TypeScript + `viem`** web app for cross-chain **inbound funding** and **payment request links** into Ascent wallets on Electroneum (`52014`) via Hyperlane Warp Routes.

Supports connecting external EIP-6963 / `window.ethereum` wallets (MetaMask, Coinbase Wallet, Rainbow, Trust Wallet, etc.) on **Ethereum (`1`)**, **Base (`8453`)**, and **Avalanche (`43114`)**.

## Quickstart

```bash
# From repo root:
npm run web:install
cp web/.env.example web/.env
# Set VITE_API_URL in web/.env (defaults to http://localhost:3001)
npm run web:dev
```

The dev server starts on `http://localhost:5173`.

## Local End-to-End Testing

1. Start the backend with `npm run backend:dev` and set `PAYMENT_LINK_BASE_URL=http://localhost:5173` in `backend/.env` (or `http://<LAN-IP>:5173` if opening from a phone).
2. In the mobile app, optionally set `EXPO_PUBLIC_PAYMENT_LINK_BASE_URL=http://<LAN-IP>:5173` in `mobile/.env`.
3. Create a funding or payment link from **Ascent AI** (e.g. `"Fund my wallet with 50 USDC from Base"`) or **Receive → Fund from Chain / Payment Link**.
4. Open `/pay/<intentCode>` (or paste the 12-character code at `http://localhost:5173`).
5. Connect an external wallet — switching accounts in MetaMask syncs automatically via `accountsChanged`, or use **Disconnect** to pick another wallet.
6. Note: Hyperlane Warp Route contracts run on **Mainnet** (`ethereum`, `base`, `avalanche` → `electroneum`).

## Verification Scripts

```bash
npm run web:typecheck
npm run web:test
npm run web:build
```

## Hosting / SPA Routing

Because links use clean paths (`/pay/<intentCode>`), configure your static host (Cloudflare Pages, Vercel, Netlify, etc.) to rewrite `/pay/*` → `/index.html` with status `200`, and set `VITE_API_URL` to your deployed Ascent backend URL.
