import { UnauthorizedException, type ExecutionContext } from "@nestjs/common";
import type { OpenfortService } from "../../openfort/openfort.service";
import {
  OpenfortAuthGuard,
  type AuthenticatedRequest,
} from "./openfort-auth.guard";

function createContext(request: AuthenticatedRequest): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

describe("OpenfortAuthGuard", () => {
  it("throws 401 when Authorization header is missing", async () => {
    const openfortService = {
      verifySessionToken: jest.fn(),
    } as unknown as OpenfortService;
    const guard = new OpenfortAuthGuard(openfortService);

    await expect(
      guard.canActivate(createContext({ headers: {} }))
    ).rejects.toThrow(UnauthorizedException);
  });

  it("throws 401 when token verification returns null", async () => {
    const verifySessionToken = jest.fn().mockResolvedValue(null);
    const guard = new OpenfortAuthGuard({
      verifySessionToken,
    } as unknown as OpenfortService);

    await expect(
      guard.canActivate(
        createContext({ headers: { authorization: "Bearer bad-token" } })
      )
    ).rejects.toThrow(UnauthorizedException);
    expect(verifySessionToken).toHaveBeenCalledWith("bad-token");
  });

  it("attaches openfortUser and returns true for valid token", async () => {
    const verified = {
      playerId: "usr_123",
      email: "amina@example.com",
      name: "Amina",
    };
    const verifySessionToken = jest.fn().mockResolvedValue(verified);
    const guard = new OpenfortAuthGuard({
      verifySessionToken,
    } as unknown as OpenfortService);
    const request: AuthenticatedRequest = {
      headers: { authorization: "Bearer valid-token" },
    };

    const allowed = await guard.canActivate(createContext(request));
    expect(allowed).toBe(true);
    expect(request.openfortUser).toEqual(verified);
  });
});
