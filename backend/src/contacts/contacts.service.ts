import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";
import { AuthService } from "../auth/auth.service";
import { User, type UserDocument } from "../auth/schemas/user.schema";
import {
  IndexedTransaction,
  type IndexedTransactionDocument,
} from "../indexer/schemas/transaction.schema";
import {
  normalizeHandle,
  type RecentRecipientDto,
  type ResolveContactResponseDto,
} from "./dto/contacts.dto";

const EVM_ADDRESS_REGEX = /^0x[a-fA-F0-9]{40}$/;
const HANDLE_REGEX = /^[a-z0-9_]{3,24}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Injectable()
export class ContactsService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(IndexedTransaction.name)
    private readonly txModel: Model<IndexedTransactionDocument>,
    private readonly authService: AuthService
  ) {}

  async reserveHandle(
    playerId: string,
    handle: string
  ): Promise<{ handle: string; walletAddress: string }> {
    let updated: User | null = null;
    try {
      updated = await this.userModel
        .findOneAndUpdate(
          { openfortPlayerId: playerId },
          { $set: { handle } },
          { new: true, runValidators: true }
        )
        .lean<User>()
        .exec();
    } catch (error) {
      const code = (error as { code?: number })?.code;
      if (code === 11000) {
        throw new ConflictException("That @handle is already taken.");
      }
      throw error;
    }

    if (!updated) {
      throw new NotFoundException(
        "User profile not found. Please sign in and sync your wallet first."
      );
    }

    return {
      handle: updated.handle ?? handle,
      walletAddress: updated.walletAddress,
    };
  }

  async resolveContact(rawQuery: string): Promise<ResolveContactResponseDto> {
    const query = rawQuery.trim();
    if (!query) {
      throw new BadRequestException("Search query is required.");
    }

    if (EVM_ADDRESS_REGEX.test(query)) {
      const normalizedAddress = query.toLowerCase();
      const user = await this.userModel
        .findOne({ walletAddress: normalizedAddress })
        .select("walletAddress handle name avatarUrl")
        .lean<User>()
        .exec();

      if (!user) {
        return {
          found: true,
          walletAddress: normalizedAddress,
          isExternal: true,
        };
      }

      return {
        found: true,
        walletAddress: user.walletAddress,
        handle: user.handle,
        name: user.name,
        avatarUrl: user.avatarUrl,
        isExternal: false,
      };
    }

    if (EMAIL_REGEX.test(query)) {
      const user = await this.userModel
        .findOne({ email: query.toLowerCase() })
        .select("walletAddress handle name avatarUrl")
        .lean<User>()
        .exec();

      if (!user) {
        return { found: false };
      }

      return {
        found: true,
        walletAddress: user.walletAddress,
        handle: user.handle,
        name: user.name,
        avatarUrl: user.avatarUrl,
        isExternal: false,
      };
    }

    const handle = normalizeHandle(query);
    if (!HANDLE_REGEX.test(handle)) {
      return { found: false };
    }

    const user = await this.userModel
      .findOne({ handle })
      .select("walletAddress handle name avatarUrl")
      .lean<User>()
      .exec();

    if (!user) {
      return { found: false };
    }

    return {
      found: true,
      walletAddress: user.walletAddress,
      handle: user.handle,
      name: user.name,
      avatarUrl: user.avatarUrl,
      isExternal: false,
    };
  }

  async getRecentRecipients(
    playerId: string,
    limit = 10
  ): Promise<{ items: RecentRecipientDto[] }> {
    const profile = await this.authService.getProfile(playerId).catch(() => null);
    if (!profile) {
      return { items: [] };
    }

    const safeLimit = Math.min(Math.max(1, limit), 25);
    const wallet = profile.walletAddress.toLowerCase();

    const txs = await this.txModel
      .find({ from: wallet, kind: "erc20_transfer" })
      .sort({ blockNumber: -1, logIndex: -1 })
      .limit(safeLimit * 5)
      .lean<IndexedTransaction[]>()
      .exec();

    const seen = new Map<string, Date>();
    for (const tx of txs) {
      const recipient = tx.to.toLowerCase();
      if (recipient === wallet || seen.has(recipient)) {
        continue;
      }
      seen.set(
        recipient,
        tx.timestamp instanceof Date ? tx.timestamp : new Date(tx.timestamp)
      );
      if (seen.size >= safeLimit) {
        break;
      }
    }

    const addresses = Array.from(seen.keys());
    if (addresses.length === 0) {
      return { items: [] };
    }

    const users = await this.userModel
      .find({ walletAddress: { $in: addresses } })
      .select("walletAddress handle name avatarUrl")
      .lean<User[]>()
      .exec();

    const userByAddress = new Map(
      users.map((u) => [u.walletAddress.toLowerCase(), u])
    );

    const items: RecentRecipientDto[] = addresses.map((addr) => {
      const matched = userByAddress.get(addr);
      const lastSentAt = seen.get(addr) ?? new Date(0);
      return {
        walletAddress: addr,
        handle: matched?.handle,
        name: matched?.name,
        avatarUrl: matched?.avatarUrl,
        lastSentAt: lastSentAt.toISOString(),
      };
    });

    return { items };
  }
}
