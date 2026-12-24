import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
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
  type SavedContactDto,
} from "./dto/contacts.dto";
import {
  SavedContact,
  type SavedContactDocument,
} from "./schemas/saved-contact.schema";

const EVM_ADDRESS_REGEX = /^0x[a-fA-F0-9]{40}$/;
const HANDLE_REGEX = /^[a-z0-9_]{3,24}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Injectable()
export class ContactsService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(IndexedTransaction.name)
    private readonly txModel: Model<IndexedTransactionDocument>,
    private readonly authService: AuthService,
    @Optional()
    @InjectModel(SavedContact.name)
    private readonly savedContactModel?: Model<SavedContactDocument>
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

  async resolveContact(
    rawQuery: string,
    playerId?: string
  ): Promise<ResolveContactResponseDto> {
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

    // Check user-saved contact nickname first (e.g. "Mom")
    if (playerId && this.savedContactModel) {
      const nicknameNormalized = query.toLowerCase();
      const saved = await this.savedContactModel
        .findOne({ playerId, nicknameNormalized })
        .lean<SavedContact>()
        .exec()
        .catch(() => null);

      if (saved) {
        return {
          found: true,
          walletAddress: saved.walletAddress,
          handle: saved.handle,
          nickname: saved.nickname,
          name: saved.nickname,
          isExternal: !saved.handle,
        };
      }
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

  async saveContact(
    playerId: string,
    params: { nickname: string; recipient: string }
  ): Promise<SavedContactDto> {
    if (!this.savedContactModel) {
      throw new NotFoundException("Saved contacts storage is unavailable.");
    }

    const resolved = await this.resolveContact(params.recipient);
    if (!resolved.found || !resolved.walletAddress) {
      throw new BadRequestException(
        `Couldn't find a wallet matching "${params.recipient}".`
      );
    }

    const cleanNickname = params.nickname.trim();
    const nicknameNormalized = cleanNickname.toLowerCase();
    const emailCandidate = EMAIL_REGEX.test(params.recipient.trim())
      ? params.recipient.trim().toLowerCase()
      : undefined;

    const updated = await this.savedContactModel
      .findOneAndUpdate(
        { playerId, nicknameNormalized },
        {
          $set: {
            nickname: cleanNickname,
            nicknameNormalized,
            walletAddress: resolved.walletAddress.toLowerCase(),
            ...(resolved.handle ? { handle: resolved.handle } : {}),
            ...(emailCandidate ? { email: emailCandidate } : {}),
          },
        },
        { upsert: true, new: true, runValidators: true }
      )
      .lean<SavedContact>()
      .exec();

    const doc = updated ?? {
      nickname: cleanNickname,
      walletAddress: resolved.walletAddress.toLowerCase(),
      handle: resolved.handle,
      email: emailCandidate,
      updatedAt: new Date(),
    };

    return {
      nickname: doc.nickname,
      walletAddress: doc.walletAddress,
      ...(doc.handle ? { handle: doc.handle } : {}),
      ...(doc.email ? { email: doc.email } : {}),
      updatedAt:
        doc.updatedAt instanceof Date
          ? doc.updatedAt.toISOString()
          : new Date().toISOString(),
    };
  }

  async listSavedContacts(
    playerId: string
  ): Promise<{ items: SavedContactDto[] }> {
    if (!this.savedContactModel) {
      return { items: [] };
    }

    const docs = await this.savedContactModel
      .find({ playerId })
      .sort({ nicknameNormalized: 1 })
      .lean<SavedContact[]>()
      .exec();

    return {
      items: docs.map((doc) => ({
        nickname: doc.nickname,
        walletAddress: doc.walletAddress,
        ...(doc.handle ? { handle: doc.handle } : {}),
        ...(doc.email ? { email: doc.email } : {}),
        updatedAt:
          doc.updatedAt instanceof Date
            ? doc.updatedAt.toISOString()
            : new Date().toISOString(),
      })),
    };
  }

  async deleteSavedContact(
    playerId: string,
    nickname: string
  ): Promise<{ deleted: true }> {
    if (!this.savedContactModel) {
      return { deleted: true };
    }
    const nicknameNormalized = nickname.trim().toLowerCase();
    await this.savedContactModel
      .deleteOne({ playerId, nicknameNormalized })
      .exec();
    return { deleted: true };
  }

  async getRecentRecipients(
    playerId: string,
    limit = 10
  ): Promise<{ items: RecentRecipientDto[] }> {
    const profile = await this.authService
      .getProfile(playerId)
      .catch(() => null);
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
