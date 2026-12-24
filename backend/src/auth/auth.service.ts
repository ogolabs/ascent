import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";
import type { VerifiedOpenfortUser } from "../openfort/openfort.service";
import type { SyncUserRequestDto, UserProfileDto } from "./dto/auth.dto";
import { User, type UserDocument } from "./schemas/user.schema";

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>
  ) {}

  private toProfileDto(doc: User): UserProfileDto {
    return {
      openfortPlayerId: doc.openfortPlayerId,
      walletAddress: doc.walletAddress,
      handle: doc.handle,
      email: doc.email,
      name: doc.name,
      avatarUrl: doc.avatarUrl,
      linkedProviders: doc.linkedProviders ?? [],
      chainId: doc.chainId,
      ...(doc.spendingLimits ? { spendingLimits: doc.spendingLimits } : {}),
      lastLoginAt:
        doc.lastLoginAt instanceof Date
          ? doc.lastLoginAt.toISOString()
          : String(doc.lastLoginAt),
    };
  }

  async syncUser(
    authUser: VerifiedOpenfortUser,
    dto: SyncUserRequestDto
  ): Promise<UserProfileDto> {
    const resolvedEmail = (dto.email ?? authUser.email)?.trim().toLowerCase();
    const resolvedName = (dto.name ?? authUser.name)?.trim();
    const normalizedWallet = dto.walletAddress.toLowerCase();

    const update: Record<string, unknown> = {
      $setOnInsert: {
        openfortPlayerId: authUser.playerId,
      },
      $set: {
        walletAddress: normalizedWallet,
        chainId: dto.chainId,
        lastLoginAt: new Date(),
        ...(resolvedEmail ? { email: resolvedEmail } : {}),
        ...(resolvedName ? { name: resolvedName } : {}),
        ...(dto.avatarUrl ? { avatarUrl: dto.avatarUrl } : {}),
      },
    };

    if (dto.linkedProviders?.length) {
      update.$addToSet = {
        linkedProviders: { $each: dto.linkedProviders },
      };
    }

    const updated = await this.userModel
      .findOneAndUpdate({ openfortPlayerId: authUser.playerId }, update, {
        upsert: true,
        new: true,
        runValidators: true,
      })
      .lean<User>()
      .exec();

    if (!updated) {
      throw new NotFoundException("Failed to sync user profile.");
    }

    return this.toProfileDto(updated);
  }

  async getProfile(openfortPlayerId: string): Promise<UserProfileDto> {
    const user = await this.userModel
      .findOne({ openfortPlayerId })
      .lean<User>()
      .exec();

    if (!user) {
      throw new NotFoundException("User profile not found.");
    }

    return this.toProfileDto(user);
  }

  async updateSpendingLimits(
    openfortPlayerId: string,
    limits: { perTxUsd?: number | null; dailyUsd?: number | null }
  ): Promise<UserProfileDto> {
    const setFields: Record<string, number | null> = {};
    if (limits.perTxUsd !== undefined) {
      setFields["spendingLimits.perTxUsd"] = limits.perTxUsd;
    }
    if (limits.dailyUsd !== undefined) {
      setFields["spendingLimits.dailyUsd"] = limits.dailyUsd;
    }

    const updated = await this.userModel
      .findOneAndUpdate(
        { openfortPlayerId },
        { $set: setFields },
        { new: true, runValidators: true }
      )
      .lean<User>()
      .exec();

    if (!updated) {
      throw new NotFoundException("User profile not found.");
    }

    return this.toProfileDto(updated);
  }
}
