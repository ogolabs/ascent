import { useEffect, useState } from "react";
import { formatUnits, type Address } from "viem";
import {
  fetchHyperlaneStatus,
  fetchPaymentIntent,
  type PaymentIntentResponse,
} from "./lib/api";
import {
  connectWalletAccount,
  executeInboundBridge,
  friendlyWebError,
  type BridgeStep,
} from "./lib/bridgeExecutor";
import {
  getSourceChainMeta,
  parseIntentCodeFromLocation,
  shortAddress,
} from "./lib/chains";
import {
  discoverInjectedWallets,
  subscribeWalletEvents,
  type DiscoveredWallet,
} from "./lib/wallets";

const STEP_LABELS: Record<BridgeStep, string> = {
  idle: "Approve & Bridge to Electroneum",
  switching_chain: "Switching network in wallet...",
  checking_balance: "Checking balance & bridge fee...",
  resetting_allowance: "Resetting token allowance...",
  approving: "Step 1/2: Approving token...",
  bridging: "Step 2/2: Confirm bridge in wallet...",
  recording: "Saving bridge status...",
  done: "Bridge Submitted",
};

export function App() {
  const [intentCode, setIntentCode] = useState<string | null>(() =>
    parseIntentCodeFromLocation(window.location.pathname, window.location.search)
  );
  const [lookupInput, setLookupInput] = useState("");
  const [intent, setIntent] = useState<PaymentIntentResponse | null>(null);
  const [loading, setLoading] = useState(Boolean(intentCode));
  const [error, setError] = useState<string | null>(null);

  const [wallets, setWallets] = useState<DiscoveredWallet[]>([]);
  const [selectedWallet, setSelectedWallet] = useState<DiscoveredWallet | null>(
    null
  );
  const [account, setAccount] = useState<Address | null>(null);
  const [step, setStep] = useState<BridgeStep>("idle");
  const [sourceTxHash, setSourceTxHash] = useState<string | null>(null);
  const [messageId, setMessageId] = useState<string | null>(null);
  const [delivered, setDelivered] = useState(false);

  useEffect(() => discoverInjectedWallets(setWallets), []);

  useEffect(() => {
    if (!selectedWallet) return;
    return subscribeWalletEvents(selectedWallet.provider, {
      onAccountsChanged: (nextAccount) => {
        if (nextAccount) {
          setAccount(nextAccount);
          setError(null);
        } else {
          setAccount(null);
          setSelectedWallet(null);
        }
      },
      onChainChanged: () => {
        setError(null);
      },
    });
  }, [selectedWallet]);

  useEffect(() => {
    if (!intentCode) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);

    void fetchPaymentIntent(intentCode)
      .then((data) => {
        if (cancelled) return;
        setIntent(data);
        if (data.messageId) setMessageId(data.messageId);
        if (data.status === "delivered") setDelivered(true);
      })
      .catch((err) => {
        if (!cancelled) setError(friendlyWebError(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [intentCode]);

  useEffect(() => {
    if (!messageId || delivered) return;
    const poll = () => {
      void fetchHyperlaneStatus(messageId)
        .then((status) => {
          if (status.delivered) setDelivered(true);
        })
        .catch(() => undefined);
    };
    poll();
    const timer = window.setInterval(poll, 10_000);
    return () => window.clearInterval(timer);
  }, [delivered, messageId]);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = lookupInput.trim();
    if (!/^[a-zA-Z0-9_-]{6,64}$/.test(cleaned)) {
      setError("Enter a valid payment link code.");
      return;
    }
    window.history.pushState({}, "", `/pay/${cleaned}`);
    setIntentCode(cleaned);
  };

  const handleConnect = async (wallet: DiscoveredWallet) => {
    setError(null);
    try {
      const addr = await connectWalletAccount(wallet.provider);
      setSelectedWallet(wallet);
      setAccount(addr);
    } catch (err) {
      setError(friendlyWebError(err));
    }
  };

  const handleBridge = async () => {
    if (!selectedWallet || !account || !intent) return;
    setError(null);
    try {
      const result = await executeInboundBridge({
        provider: selectedWallet.provider,
        account,
        intent,
        onStep: setStep,
      });
      setSourceTxHash(result.sourceTxHash);
      if (result.messageId) setMessageId(result.messageId);
    } catch (err) {
      setStep("idle");
      setError(friendlyWebError(err));
    }
  };

  const sourceMeta = intent ? getSourceChainMeta(intent.route.sourceChain) : null;
  const formattedAmount = intent
    ? formatUnits(BigInt(intent.route.amountBaseUnits), intent.route.decimals)
    : "0";
  const isBusy = step !== "idle" && step !== "done";
  const isClosed =
    intent?.status === "expired" ||
    intent?.status === "delivered" ||
    Boolean(sourceTxHash);

  return (
    <main className="page-shell">
      <header className="brand-header">
        <img
          src="/full-logo-white.png"
          alt="Ascent Wallet"
          className="brand-logo"
        />
        <p className="brand-tagline">
          Cross-chain stablecoin funding to Electroneum
        </p>
      </header>

      <section className="card">
        {!intentCode ? (
          <form onSubmit={handleLookup}>
            <h1 className="card-title">Open a Funding Link</h1>
            <p className="subtitle" style={{ marginTop: 8 }}>
              Paste the code from an Ascent funding or payment request link to
              bridge USDC or USDT into Electroneum.
            </p>
            {error ? <div className="alert alert-error">{error}</div> : null}
            <label htmlFor="intent-code" className="input-label">
              Payment Link Code
            </label>
            <input
              id="intent-code"
              className="text-input"
              value={lookupInput}
              onChange={(e) => {
                setLookupInput(e.target.value);
                setError(null);
              }}
              placeholder="e.g. a1b2c3d4e5f6"
            />
            <button type="submit" className="btn-primary">
              Continue
            </button>
          </form>
        ) : loading ? (
          <div style={{ textAlign: "center", padding: "24px 0" }}>
            <p className="subtitle" style={{ margin: 0 }}>
              Loading funding details...
            </p>
          </div>
        ) : !intent ? (
          <div>
            <h1 className="card-title" style={{ marginBottom: 10 }}>
              Link Unavailable
            </h1>
            {error ? <div className="alert alert-error">{error}</div> : null}
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                window.history.pushState({}, "", "/");
                setIntentCode(null);
                setError(null);
              }}
            >
              Try another code
            </button>
          </div>
        ) : (
          <div>
            <div className="card-header">
              <h1 className="card-title">Fund Ascent Wallet</h1>
              <span
                className={`badge ${delivered ? "badge-success" : ""}`}
              >
                {delivered
                  ? "Delivered"
                  : sourceTxHash || intent.status === "submitted"
                    ? "In Transit"
                    : intent.status}
              </span>
            </div>

            <div className="amount-display">
              {formattedAmount} {intent.route.symbol}
            </div>
            <p className="subtitle">
              {intent.memo
                ? intent.memo
                : `Bridge from ${sourceMeta?.label ?? intent.route.sourceChain} straight into an Ascent Electroneum wallet via Hyperlane.`}
            </p>

            <div className="summary-box">
              <div className="summary-row">
                <span className="summary-label">Route</span>
                <span className="summary-value">
                  {sourceMeta?.label ?? intent.route.sourceChain} → Electroneum
                </span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Recipient (Electroneum)</span>
                <span className="summary-value mono" title={intent.route.recipientAddress}>
                  {shortAddress(intent.route.recipientAddress)}
                </span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Expires</span>
                <span className="summary-value">
                  {new Date(intent.expiresAt).toLocaleString()}
                </span>
              </div>
              {account ? (
                <div className="summary-row">
                  <span className="summary-label">Connected Wallet</span>
                  <span
                    className="summary-value mono"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <span>{shortAddress(account)}</span>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setAccount(null);
                        setSelectedWallet(null);
                        setError(null);
                      }}
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "#5CC6FF",
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: isBusy ? "not-allowed" : "pointer",
                        padding: 0,
                        textDecoration: "underline",
                      }}
                    >
                      Disconnect
                    </button>
                  </span>
                </div>
              ) : null}
            </div>

            {error ? <div className="alert alert-error">{error}</div> : null}

            {delivered ? (
              <div className="alert alert-success">
                Delivered to Electroneum! Funds are now visible inside the
                Ascent wallet balance.
              </div>
            ) : messageId ? (
              <div className="alert alert-info">
                Hyperlane is delivering your transfer to Electroneum. Checking
                status automatically every 10 seconds...
              </div>
            ) : intent.status === "expired" ? (
              <div className="alert alert-error">
                This link has expired. Create a new link inside Ascent.
              </div>
            ) : !account ? (
              <div>
                <p className="input-label">Connect an external wallet</p>
                {wallets.length === 0 ? (
                  <div className="alert alert-info">
                    No browser wallet detected. Open this link inside MetaMask,
                    Coinbase Wallet, Rainbow, or Trust Wallet on mobile.
                  </div>
                ) : (
                  <div className="wallet-list">
                    {wallets.map((w) => (
                      <button
                        key={w.uuid}
                        type="button"
                        className="wallet-item"
                        onClick={() => void handleConnect(w)}
                      >
                        {w.icon ? (
                          <img src={w.icon} alt="" className="wallet-icon" />
                        ) : null}
                        <span>Connect {w.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                className="btn-primary"
                disabled={isBusy || isClosed}
                onClick={() => void handleBridge()}
              >
                {STEP_LABELS[step]}
              </button>
            )}

            {sourceTxHash || messageId ? (
              <div className="link-row">
                {sourceTxHash && sourceMeta ? (
                  <a
                    href={`${sourceMeta.explorerUrl}/tx/${sourceTxHash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary"
                  >
                    {sourceMeta.label} Tx
                  </a>
                ) : null}
                {messageId ? (
                  <a
                    href={`https://explorer.hyperlane.xyz/message/${messageId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary"
                  >
                    Hyperlane Explorer
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        )}
      </section>

      <p className="footer-note">
        Non-custodial transfer powered by Hyperlane Warp Routes. Ascent never
        accesses your private key or seed phrase.
      </p>
    </main>
  );
}
