import {
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import Openfort from "@openfort/openfort-node";

export interface VerifiedOpenfortUser {
  playerId: string;
  email?: string;
  name?: string;
  expiresAt?: string;
}

@Injectable()
export class OpenfortService {
  private client: Openfort | null = null;

  constructor(private readonly configService: ConfigService) {}

  private getClient(): Openfort {
    if (this.client) {
      return this.client;
    }

    const secretKey = this.configService.get<string>("OPENFORT_SECRET_KEY")?.trim();
    const publishableKey = this.configService
      .get<string>("OPENFORT_PUBLISHABLE_KEY")
      ?.trim();

    if (!secretKey || !publishableKey) {
      throw new ServiceUnavailableException(
        "Openfort server credentials are not configured."
      );
    }

    this.client = new Openfort(secretKey, { publishableKey });
    return this.client;
  }

  async verifySessionToken(
    accessToken: string
  ): Promise<VerifiedOpenfortUser | null> {
    if (!accessToken) {
      return null;
    }

    const client = this.getClient();
    const result = await client.iam
      .getSession({ accessToken })
      .catch(() => null);

    if (!result?.user?.id) {
      return null;
    }

    const rawUser = result.user as {
      id: string;
      email?: string;
      name?: string;
    };
    const rawSession = result.session as { expiresAt?: string | Date } | undefined;

    return {
      playerId: rawUser.id,
      email: rawUser.email,
      name: rawUser.name,
      expiresAt:
        rawSession?.expiresAt instanceof Date
          ? rawSession.expiresAt.toISOString()
          : rawSession?.expiresAt,
    };
  }

  async createShieldEncryptionSession(): Promise<string> {
    const shieldPublishableKey = this.configService
      .get<string>("SHIELD_PUBLISHABLE_KEY")
      ?.trim();
    const shieldSecretKey = this.configService
      .get<string>("SHIELD_SECRET_KEY")
      ?.trim();
    const shieldEncryptionShare = this.configService
      .get<string>("SHIELD_ENCRYPTION_SHARE")
      ?.trim();

    if (!shieldPublishableKey || !shieldSecretKey || !shieldEncryptionShare) {
      throw new ServiceUnavailableException(
        "Openfort Shield credentials are not configured."
      );
    }

    const client = this.getClient();
    const session = await client.createEncryptionSession(
      shieldPublishableKey,
      shieldSecretKey,
      shieldEncryptionShare
    );

    if (!session || typeof session !== "string") {
      throw new ServiceUnavailableException(
        "Shield returned an invalid encryption session."
      );
    }

    return session;
  }
}
