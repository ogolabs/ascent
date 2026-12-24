import { NotFoundException } from "@nestjs/common";
import type { Model } from "mongoose";
import { AuthService } from "./auth.service";
import type { UserDocument } from "./schemas/user.schema";

describe("AuthService", () => {
  it("atomically upserts user with lowercased walletAddress and $addToSet providers", async () => {
    const now = new Date("2026-12-24T08:00:00.000Z");
    const exec = jest.fn().mockResolvedValue({
      openfortPlayerId: "usr_123",
      walletAddress: "0x71c7656ec7ab88b098defb751b7401b5f6d8976f",
      email: "amina@example.com",
      name: "Amina Yusuf",
      linkedProviders: ["google"],
      chainId: 5201420,
      lastLoginAt: now,
    });
    const lean = jest.fn().mockReturnValue({ exec });
    const findOneAndUpdate = jest.fn().mockReturnValue({ lean });

    const service = new AuthService({
      findOneAndUpdate,
    } as unknown as Model<UserDocument>);

    const result = await service.syncUser(
      { playerId: "usr_123", email: "amina@example.com", name: "Amina Yusuf" },
      {
        walletAddress: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
        chainId: 5201420,
        linkedProviders: ["google"],
      }
    );

    expect(findOneAndUpdate).toHaveBeenCalledWith(
      { openfortPlayerId: "usr_123" },
      expect.objectContaining({
        $setOnInsert: { openfortPlayerId: "usr_123" },
        $set: expect.objectContaining({
          walletAddress: "0x71c7656ec7ab88b098defb751b7401b5f6d8976f",
          chainId: 5201420,
          email: "amina@example.com",
          name: "Amina Yusuf",
        }),
        $addToSet: {
          linkedProviders: { $each: ["google"] },
        },
      }),
      { upsert: true, new: true, runValidators: true }
    );
    expect(result.walletAddress).toBe(
      "0x71c7656ec7ab88b098defb751b7401b5f6d8976f"
    );
    expect(result.lastLoginAt).toBe(now.toISOString());
  });

  it("throws NotFoundException when profile does not exist", async () => {
    const exec = jest.fn().mockResolvedValue(null);
    const lean = jest.fn().mockReturnValue({ exec });
    const findOne = jest.fn().mockReturnValue({ lean });

    const service = new AuthService({
      findOne,
    } as unknown as Model<UserDocument>);

    await expect(service.getProfile("missing_user")).rejects.toThrow(
      NotFoundException
    );
  });
});
