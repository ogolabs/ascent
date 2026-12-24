import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { z } from "zod";

export const RESERVED_HANDLES = new Set([
  "admin",
  "ascent",
  "support",
  "system",
  "treasury",
  "relayer",
  "official",
]);

export function normalizeHandle(raw: string): string {
  return raw.trim().replace(/^@+/, "").toLowerCase();
}

export const reserveHandleZodSchema = z.object({
  handle: z
    .string()
    .transform(normalizeHandle)
    .pipe(
      z
        .string()
        .regex(
          /^[a-z0-9_]{3,24}$/,
          "Handle must be 3-24 characters using lowercase letters, numbers, or underscores"
        )
        .refine((val) => !RESERVED_HANDLES.has(val), "That handle is reserved")
    ),
});

export class ReserveHandleRequestDto {
  @ApiProperty({
    description: "Desired unique Ascent @handle (3-24 chars, a-z, 0-9, _)",
    example: "amina_yusuf",
  })
  handle: string;
}

export class ReserveHandleResponseDto {
  @ApiProperty({ example: "amina_yusuf" })
  handle: string;

  @ApiProperty({ example: "0x71c7656ec7ab88b098defb751b7401b5f6d8976f" })
  walletAddress: string;
}

export class ResolveContactResponseDto {
  @ApiProperty({ example: true })
  found: boolean;

  @ApiPropertyOptional({
    example: "0x71c7656ec7ab88b098defb751b7401b5f6d8976f",
  })
  walletAddress?: string;

  @ApiPropertyOptional({ example: "amina" })
  handle?: string;

  @ApiPropertyOptional({ example: "Amina Yusuf" })
  name?: string;

  @ApiPropertyOptional({ example: "https://lh3.googleusercontent.com/a/example" })
  avatarUrl?: string;

  @ApiPropertyOptional({ example: false })
  isExternal?: boolean;
}

export class RecentRecipientDto {
  @ApiProperty({ example: "0x71c7656ec7ab88b098defb751b7401b5f6d8976f" })
  walletAddress: string;

  @ApiPropertyOptional({ example: "amina" })
  handle?: string;

  @ApiPropertyOptional({ example: "Amina Yusuf" })
  name?: string;

  @ApiPropertyOptional({ example: "https://lh3.googleusercontent.com/a/example" })
  avatarUrl?: string;

  @ApiProperty({ example: "2026-12-24T09:00:00.000Z" })
  lastSentAt: string;
}

export class RecentContactsResponseDto {
  @ApiProperty({ type: [RecentRecipientDto] })
  items: RecentRecipientDto[];
}
