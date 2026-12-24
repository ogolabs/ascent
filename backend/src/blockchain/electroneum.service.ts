import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  createPublicClient,
  createWalletClient,
  defineChain,
  http,
  keccak256,
  parseAbi,
  stringToBytes,
  type Address,
  type Chain,
  type Hex,
  type PublicClient,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";

export const electroneumMainnet = defineChain({
  id: 52014,
  name: "Electroneum",
  nativeCurrency: { name: "Electroneum", symbol: "ETN", decimals: 18 },
  rpcUrls: {
    default: {
      http: ["https://rpc.electroneum.com", "https://rpc.ankr.com/electroneum"],
    },
  },
  blockExplorers: {
    default: {
      name: "Electroneum Explorer",
      url: "https://blockexplorer.electroneum.com",
    },
  },
});

export const electroneumTestnet = defineChain({
  id: 5201420,
  name: "Electroneum Testnet",
  nativeCurrency: { name: "Electroneum", symbol: "ETN", decimals: 18 },
  rpcUrls: {
    default: {
      http: [
        "https://rpc.ankr.com/electroneum_testnet",
        "https://api.electroneum.com",
      ],
    },
  },
  blockExplorers: {
    default: {
      name: "Electroneum Testnet Explorer",
      url: "https://testnet-blockexplorer.electroneum.com",
    },
  },
  testnet: true,
});

const ERC20_BALANCE_ABI = parseAbi([
  "function balanceOf(address owner) view returns (uint256)",
]);

const GAS_VAULT_ABI = parseAbi([
  "function sponsorGas(address recipient, uint256 gasAmount, bytes32 intentId) external",
]);

@Injectable()
export class ElectroneumService {
  private readonly chain: Chain;
  private readonly rpcUrl: string;
  private readonly publicClient: PublicClient;

  constructor(private readonly configService: ConfigService) {
    const network =
      this.configService.get<string>("ELECTRONEUM_NETWORK") ?? "testnet";
    this.chain =
      network === "mainnet" ? electroneumMainnet : electroneumTestnet;
    this.rpcUrl =
      this.configService.get<string>("ELECTRONEUM_RPC_URL")?.trim() ||
      this.chain.rpcUrls.default.http[0];

    this.publicClient = createPublicClient({
      chain: this.chain,
      transport: http(this.rpcUrl),
    }) as PublicClient;
  }

  getChain(): Chain {
    return this.chain;
  }

  getNetwork(): "mainnet" | "testnet" {
    return this.chain.id === 52014 ? "mainnet" : "testnet";
  }

  getPublicClient(): PublicClient {
    return this.publicClient;
  }

  async getErc20Balance(
    tokenAddress: Address,
    walletAddress: Address
  ): Promise<bigint> {
    return (await this.publicClient.readContract({
      address: tokenAddress,
      abi: ERC20_BALANCE_ABI,
      functionName: "balanceOf",
      args: [walletAddress],
    })) as bigint;
  }

  async getNativeBalance(walletAddress: Address): Promise<bigint> {
    return this.publicClient.getBalance({ address: walletAddress });
  }

  async estimateGasPrice(): Promise<bigint> {
    return this.publicClient.getGasPrice();
  }

  async sendRawTransaction(serializedTransaction: Hex): Promise<Hex> {
    return this.publicClient.sendRawTransaction({ serializedTransaction });
  }

  async callSponsorGas(params: {
    vaultAddress: Address;
    recipient: Address;
    gasAmountWei: bigint;
    intentId: string;
  }): Promise<Hex> {
    const relayerKey = this.configService
      .get<string>("RELAYER_PRIVATE_KEY")
      ?.trim();
    if (!relayerKey || !/^0x[a-fA-F0-9]{64}$/.test(relayerKey)) {
      throw new ServiceUnavailableException(
        "Relayer wallet credentials are not configured."
      );
    }

    const account = privateKeyToAccount(relayerKey as Hex);
    const walletClient = createWalletClient({
      account,
      chain: this.chain,
      transport: http(this.rpcUrl),
    });

    const intentHash = keccak256(stringToBytes(params.intentId));

    const hash = await walletClient.writeContract({
      address: params.vaultAddress,
      abi: GAS_VAULT_ABI,
      functionName: "sponsorGas",
      args: [params.recipient, params.gasAmountWei, intentHash],
      account,
      chain: this.chain,
    });

    const receipt = await this.publicClient.waitForTransactionReceipt({
      hash,
      timeout: 30_000,
    });
    if (receipt.status !== "success") {
      throw new ServiceUnavailableException(
        "Gas sponsorship transaction reverted on-chain."
      );
    }

    return hash;
  }
}
