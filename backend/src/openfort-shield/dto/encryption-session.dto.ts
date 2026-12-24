import { ApiProperty } from "@nestjs/swagger";

export class EncryptionSessionResponseDto {
  @ApiProperty({
    description:
      "Single-use Openfort Shield encryption session identifier for Automatic Recovery.",
    example: "ses_01hxyz1234567890abcdef",
  })
  session: string;
}
