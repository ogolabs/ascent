import { ConflictException, NotFoundException } from "@nestjs/common";
import type { Model } from "mongoose";
import type { AuthService } from "../auth/auth.service";
import type { UserDocument } from "../auth/schemas/user.schema";
import type { IndexedTransactionDocument } from "../indexer/schemas/transaction.schema";
import { ContactsService } from "./contacts.service";
import { normalizeHandle, reserveHandleZodSchema } from "./dto/contacts.dto";
import type { SavedContactDocument } from "./schemas/saved-contact.schema";

describe("ContactsService", () => {
  it("normalizes handles and rejects reserved names", () => {
    expect(normalizeHandle("  @Amina_99 ")).toBe("amina_99");
    expect(reserveHandleZodSchema.safeParse({ handle: "@amina_99" }).success).toBe(
      true
    );
    expect(reserveHandleZodSchema.safeParse({ handle: "admin" }).success).toBe(
      false
    );
    expect(reserveHandleZodSchema.safeParse({ handle: "ab" }).success).toBe(
      false
    );
  });

  it("throws ConflictException when duplicate handle hits Mongo error 11000", async () => {
    const exec = jest.fn().mockRejectedValue({ code: 11000 });
    const lean = jest.fn().mockReturnValue({ exec });
    const findOneAndUpdate = jest.fn().mockReturnValue({ lean });

    const service = new ContactsService(
      { findOneAndUpdate } as unknown as Model<UserDocument>,
      {} as unknown as Model<IndexedTransactionDocument>,
      {} as unknown as AuthService
    );

    await expect(service.reserveHandle("usr_1", "taken_handle")).rejects.toThrow(
      ConflictException
    );
  });

  it("throws NotFoundException when reserving handle for unsynced user", async () => {
    const exec = jest.fn().mockResolvedValue(null);
    const lean = jest.fn().mockReturnValue({ exec });
    const findOneAndUpdate = jest.fn().mockReturnValue({ lean });

    const service = new ContactsService(
      { findOneAndUpdate } as unknown as Model<UserDocument>,
      {} as unknown as Model<IndexedTransactionDocument>,
      {} as unknown as AuthService
    );

    await expect(service.reserveHandle("missing", "valid_name")).rejects.toThrow(
      NotFoundException
    );
  });

  it("resolves external EVM addresses and @handles cleanly", async () => {
    const exec = jest
      .fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        walletAddress: "0x71c7656ec7ab88b098defb751b7401b5f6d8976f",
        handle: "amina",
        name: "Amina Yusuf",
      });
    const lean = jest.fn().mockReturnValue({ exec });
    const select = jest.fn().mockReturnValue({ lean });
    const findOne = jest.fn().mockReturnValue({ select });

    const service = new ContactsService(
      { findOne } as unknown as Model<UserDocument>,
      {} as unknown as Model<IndexedTransactionDocument>,
      {} as unknown as AuthService
    );

    const ext = await service.resolveContact(
      "0x1111111111111111111111111111111111111111"
    );
    expect(ext).toEqual({
      found: true,
      walletAddress: "0x1111111111111111111111111111111111111111",
      isExternal: true,
    });

    const handleRes = await service.resolveContact("@amina");
    expect(handleRes.found).toBe(true);
    expect(handleRes.handle).toBe("amina");
  });

  it("deduplicates recent outbound recipients and enriches handles", async () => {
    const txTime = new Date("2026-12-24T09:00:00.000Z");
    const txExec = jest.fn().mockResolvedValue([
      { to: "0x2222222222222222222222222222222222222222", timestamp: txTime },
      { to: "0x2222222222222222222222222222222222222222", timestamp: txTime },
      { to: "0x3333333333333333333333333333333333333333", timestamp: txTime },
    ]);
    const userExec = jest.fn().mockResolvedValue([
      {
        walletAddress: "0x2222222222222222222222222222222222222222",
        handle: "tariq",
        name: "Tariq",
      },
    ]);

    const txModel = {
      find: () => ({
        sort: () => ({
          limit: () => ({
            lean: () => ({ exec: txExec }),
          }),
        }),
      }),
    } as unknown as Model<IndexedTransactionDocument>;

    const userModel = {
      find: () => ({
        select: () => ({
          lean: () => ({ exec: userExec }),
        }),
      }),
    } as unknown as Model<UserDocument>;

    const authService = {
      getProfile: jest.fn().mockResolvedValue({
        walletAddress: "0x1111111111111111111111111111111111111111",
      }),
    } as unknown as AuthService;

    const service = new ContactsService(userModel, txModel, authService);
    const result = await service.getRecentRecipients("usr_1", 10);

    expect(result.items).toHaveLength(2);
    expect(result.items[0].handle).toBe("tariq");
    expect(result.items[1].walletAddress).toBe(
      "0x3333333333333333333333333333333333333333"
    );
  });

  it("saves, lists, deletes, and resolves saved contact nicknames first", async () => {
    const savedDocs = new Map<string, Record<string, unknown>>();
    const savedContactModel = {
      findOne: jest.fn((filter: { playerId: string; nicknameNormalized: string }) => ({
        lean: () => ({
          exec: async () =>
            savedDocs.get(`${filter.playerId}:${filter.nicknameNormalized}`) ??
            null,
        }),
      })),
      findOneAndUpdate: jest.fn(
        (
          filter: { playerId: string; nicknameNormalized: string },
          update: { $set: Record<string, unknown> }
        ) => ({
          lean: () => ({
            exec: async () => {
              const record = {
                ...update.$set,
                updatedAt: new Date("2026-12-24T12:00:00.000Z"),
              };
              savedDocs.set(
                `${filter.playerId}:${filter.nicknameNormalized}`,
                record
              );
              return record;
            },
          }),
        })
      ),
      find: jest.fn((filter: { playerId: string }) => ({
        sort: () => ({
          lean: () => ({
            exec: async () =>
              Array.from(savedDocs.entries())
                .filter(([k]) => k.startsWith(`${filter.playerId}:`))
                .map(([, v]) => v),
          }),
        }),
      })),
      deleteOne: jest.fn((filter: { playerId: string; nicknameNormalized: string }) => ({
        exec: async () => {
          savedDocs.delete(`${filter.playerId}:${filter.nicknameNormalized}`);
        },
      })),
    };

    const userModel = {
      findOne: jest.fn().mockReturnValue({
        select: () => ({
          lean: () => ({
            exec: async () => ({
              walletAddress: "0x71c7656ec7ab88b098defb751b7401b5f6d8976f",
              handle: "amina_yusuf",
              name: "Amina Yusuf",
            }),
          }),
        }),
      }),
    } as unknown as Model<UserDocument>;

    const service = new ContactsService(
      userModel,
      {} as unknown as Model<IndexedTransactionDocument>,
      {} as unknown as AuthService,
      savedContactModel as unknown as Model<SavedContactDocument>
    );

    const saved = await service.saveContact("usr_1", {
      nickname: "Mom",
      recipient: "@amina_yusuf",
    });
    expect(saved.nickname).toBe("Mom");
    expect(saved.handle).toBe("amina_yusuf");

    const resolved = await service.resolveContact("mom", "usr_1");
    expect(resolved.found).toBe(true);
    expect(resolved.nickname).toBe("Mom");

    const list = await service.listSavedContacts("usr_1");
    expect(list.items).toHaveLength(1);

    await service.deleteSavedContact("usr_1", "Mom");
    const afterDelete = await service.listSavedContacts("usr_1");
    expect(afterDelete.items).toHaveLength(0);
  });
});
