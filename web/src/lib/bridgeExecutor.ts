import {
  createPublicClient,
  createWalletClient,
  custom,
  formatUnits,
  http,
  parseAbi,
  type Address,
  type Hex,
} from "viem";
import { recordPaymentIntentSubmission, type PaymentIntentResponse } from "./api";
import {
  ELECTRONEUM_DOMAIN_ID,
  ensureWalletOnChain,
  extractHyperlaneMessageId,
  getSourceChainMeta,
  type Eip1193Provider,
} from "./chains";

const ETHEREUM_USDT_ADDRESS = "0xdac17f958d2ee523a2206206994597c13d831ec7";

const ERC20_ABI = parseAbi([
  "function balanceOf(address account) view returns (uint256)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
]);

const WARP_ROUTER_ABI = parseAbi([
  "function quoteGasPayment(uint32 _destinationDomain) view returns (uint256)",
]);

export type BridgeStep =
  | "idle"
  | "switching_chain"
  | "checking_balance"
  | "approving"
  | "resetting_allowance"
  | "bridging"
  | "recording"
  | "done";

export interface InboundBridgeResult {
  sourceTxHash: Hex;
  messageId: string | null;
}

export async function connectWalletAccount(
  provider: Eip1193Provider
): Promise<Address> {
  const accounts = (await provider.request({
    method: "eth_requestAccounts",
  })) as string[];
  const address = accounts?.[0];
  if (!address || !/^0x[a-fA-F0-9]{40}$/.test(address)) {
    throw new Error("No wallet account was returned. Please unlock your wallet.");
  }
  return address as Address;
}

export function friendlyWebError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  if (
    lower.includes("user rejected") ||
    lower.includes("user denied") ||
    lower.includes("rejected the request") ||
    lower.includes("cancelled")
  ) {
    return "Transaction cancelled in your wallet.";
  }
  if (lower.includes("insufficient funds")) {
    return "Insufficient native gas balance to cover network fees on this chain.";
  }
  if (raw.length > 160 || lower.includes("0x")) {
    return "We couldn't complete this transaction. Please check your wallet and try again.";
  }
  return raw || "Something went wrong. Please try again.";
}

export async function executeInboundBridge(params: {
  provider: Eip1193Provider;
  account: Address;
  intent: PaymentIntentResponse;
  onStep: (step: BridgeStep) => void;
}): Promise<InboundBridgeResult> {
  const { provider, account: requestedAccount, intent, onStep } = params;
  const meta = getSourceChainMeta(intent.route.sourceChain);
  if (!meta) {
    throw new Error(`Unsupported source network: ${intent.route.sourceChain}.`);
  }

  const liveAccounts = (await provider
    .request({ method: "eth_accounts" })
    .catch(() => null)) as string[] | null;
  const liveFirst = liveAccounts?.[0];
  const account: Address =
    liveFirst && /^0x[a-fA-F0-9]{40}$/.test(liveFirst)
      ? (liveFirst as Address)
      : requestedAccount;

  const approveTx = intent.route.transactions[0];
  const bridgeTx = intent.route.transactions[1];
  if (!approveTx || !bridgeTx) {
    throw new Error("This payment link is missing bridge transaction details.");
  }

  const tokenAddress = approveTx.to as Address;
  const routerAddress = bridgeTx.to as Address;
  const amount = BigInt(intent.route.amountBaseUnits);

  onStep("switching_chain");
  await ensureWalletOnChain(provider, meta);

  const publicClient = createPublicClient({
    chain: meta.chain,
    transport: http(meta.rpcUrl),
  });
  const walletClient = createWalletClient({
    chain: meta.chain,
    transport: custom(provider),
  });

  onStep("checking_balance");
  const [balance, allowance, nativeBalance, interchainGasFee] =
    await Promise.all([
      publicClient.readContract({
        address: tokenAddress,
        abi: ERC20_ABI,
        functionName: "balanceOf",
        args: [account],
      }),
      publicClient.readContract({
        address: tokenAddress,
        abi: ERC20_ABI,
        functionName: "allowance",
        args: [account, routerAddress],
      }),
      publicClient.getBalance({ address: account }),
      publicClient
        .readContract({
          address: routerAddress,
          abi: WARP_ROUTER_ABI,
          functionName: "quoteGasPayment",
          args: [ELECTRONEUM_DOMAIN_ID],
        })
        .catch(() => 0n),
    ]);

  if (balance < amount) {
    const readable = formatUnits(balance, intent.route.decimals);
    throw new Error(
      `Insufficient ${intent.route.symbol} on ${meta.label} (available: ${readable} ${intent.route.symbol}).`
    );
  }

  if (nativeBalance < interchainGasFee) {
    throw new Error(
      `Insufficient ${meta.nativeSymbol} on ${meta.label} to pay Hyperlane delivery gas.`
    );
  }

  if (allowance < amount) {
    const needsZeroReset =
      allowance > 0n && tokenAddress.toLowerCase() === ETHEREUM_USDT_ADDRESS;
    if (needsZeroReset) {
      onStep("resetting_allowance");
      const resetHash = await walletClient.writeContract({
        account,
        address: tokenAddress,
        abi: ERC20_ABI,
        functionName: "approve",
        args: [routerAddress, 0n],
        chain: meta.chain,
      });
      await publicClient.waitForTransactionReceipt({ hash: resetHash });
    }

    onStep("approving");
    const approveHash = await walletClient.writeContract({
      account,
      address: tokenAddress,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [routerAddress, amount],
      chain: meta.chain,
    });
    await publicClient.waitForTransactionReceipt({ hash: approveHash });
  }

  onStep("bridging");
  const sourceTxHash = await walletClient.sendTransaction({
    account,
    to: routerAddress,
    data: bridgeTx.data as Hex,
    value: interchainGasFee,
    chain: meta.chain,
  });

  const receipt = await publicClient.waitForTransactionReceipt({
    hash: sourceTxHash,
  });
  const messageId = extractHyperlaneMessageId(receipt.logs);

  if (messageId) {
    onStep("recording");
    try {
      await recordPaymentIntentSubmission(intent.intentCode, {
        messageId,
        sourceTxHash,
      });
    } catch (err) {
      if (import.meta.env.DEV) {
        console.warn("[AscentPay:Bridge] Failed to record submission", err);
      }
    }
  }

  onStep("done");
  return { sourceTxHash, messageId };
}
