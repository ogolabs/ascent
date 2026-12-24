import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import {
  OpenfortService,
  type VerifiedOpenfortUser,
} from "../../openfort/openfort.service";

export interface AuthenticatedRequest {
  headers: {
    authorization?: string;
    [key: string]: string | string[] | undefined;
  };
  openfortUser?: VerifiedOpenfortUser;
}

@Injectable()
export class OpenfortAuthGuard implements CanActivate {
  constructor(private readonly openfortService: OpenfortService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authHeader = request.headers.authorization;

    if (typeof authHeader !== "string" || !/^Bearer\s+/i.test(authHeader)) {
      throw new UnauthorizedException("Missing Bearer access token.");
    }

    const accessToken = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!accessToken) {
      throw new UnauthorizedException("Missing Bearer access token.");
    }

    const verifiedUser =
      await this.openfortService.verifySessionToken(accessToken);
    if (!verifiedUser) {
      throw new UnauthorizedException("Invalid or expired session token.");
    }

    request.openfortUser = verifiedUser;
    return true;
  }
}
