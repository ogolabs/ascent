import type { OpenfortService } from "../openfort/openfort.service";
import { OpenfortShieldController } from "./openfort-shield.controller";

describe("OpenfortShieldController", () => {
  it("returns the created Shield encryption session", async () => {
    const createShieldEncryptionSession = jest
      .fn()
      .mockResolvedValue("ses_test_123");
    const controller = new OpenfortShieldController({
      createShieldEncryptionSession,
    } as unknown as OpenfortService);

    const response = await controller.createEncryptionSession();
    expect(createShieldEncryptionSession).toHaveBeenCalledTimes(1);
    expect(response).toEqual({ session: "ses_test_123" });
  });
});
