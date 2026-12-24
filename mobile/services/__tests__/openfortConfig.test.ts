import { describe, expect, it } from "@jest/globals";
import {
  getEncryptionSessionEndpoint,
  getOpenfortConfig,
  isOpenfortConfigured,
  resolveDevApiUrl,
} from "../openfortConfig";
import {
  extractLinkedOAuthProviders,
  normalizeOpenfortUser,
} from "../../utils/authUser";

describe("openfortConfig", () => {
  it("normalizes trailing slashes for the encryption session endpoint", () => {
    expect(getEncryptionSessionEndpoint("https://api.example.com///")).toBe(
      "https://api.example.com/openfort-shield/encryption-session"
    );
    expect(getEncryptionSessionEndpoint("  ")).toBe("");
  });

  it("reports configured only when both public keys are present", () => {
    expect(
      isOpenfortConfigured({ publishableKey: "pk_test_1", shieldPublishableKey: "" })
    ).toBe(false);
    expect(
      isOpenfortConfigured({
        publishableKey: "pk_test_1",
        shieldPublishableKey: "shield_pk_1",
      })
    ).toBe(true);

    const cfg = getOpenfortConfig({
      publishableKey: "pk_test_1",
      shieldPublishableKey: "shield_pk_1",
      apiUrl: "http://localhost:3001/",
    });
    expect(cfg.isConfigured).toBe(true);
    expect(cfg.encryptionSessionEndpoint).toBe(
      "http://localhost:3001/openfort-shield/encryption-session"
    );
  });

  it("rewrites loopback API URLs to the Metro LAN host in dev mode", () => {
    expect(
      resolveDevApiUrl("http://localhost:3001/", {
        devHost: "172.20.10.3:8081",
        isDev: true,
        platformOs: "android",
        isDevice: true,
      })
    ).toBe("http://172.20.10.3:3001");
  });

  it("rewrites loopback API URLs to 10.0.2.2 on Android emulators only", () => {
    expect(
      resolveDevApiUrl("http://localhost:3001", {
        devHost: "localhost:8081",
        isDev: true,
        platformOs: "android",
        isDevice: false,
      })
    ).toBe("http://10.0.2.2:3001");
    expect(
      resolveDevApiUrl("http://localhost:3001", {
        devHost: "localhost:8081",
        isDev: true,
        platformOs: "android",
        isDevice: true,
      })
    ).toBe("http://localhost:3001");
  });

  it("leaves non-loopback and production API URLs untouched", () => {
    expect(
      resolveDevApiUrl("https://api.ascentwallet.app/", {
        devHost: "172.20.10.3:8081",
        isDev: true,
        platformOs: "android",
        isDevice: true,
      })
    ).toBe("https://api.ascentwallet.app");
    expect(
      resolveDevApiUrl("http://localhost:3001/", {
        devHost: "172.20.10.3:8081",
        isDev: false,
        platformOs: "android",
        isDevice: false,
      })
    ).toBe("http://localhost:3001");
  });
});

describe("normalizeOpenfortUser", () => {
  it("returns null for null user", () => {
    expect(normalizeOpenfortUser(null)).toBeNull();
  });

  it("maps Google, Apple Private Relay, and wallet accounts without duplicates", () => {
    const user = normalizeOpenfortUser(
      {
        id: "usr_123",
        email: "abc@privaterelay.appleid.com",
        name: "Amina Yusuf",
        image: "https://example.com/avatar.png",
        linkedAccounts: [
          { provider: "google", accountId: "g_1" },
          { provider: "google", accountId: "g_dup" },
          { provider: "apple", accountId: "a_1" },
        ],
      },
      "0x71C7656EC7ab88b098defB751B7401B5f6d8976F"
    );

    expect(user).not.toBeNull();
    expect(user?.avatarUrl).toBe("https://example.com/avatar.png");
    expect(user?.linked_accounts.map((a) => a.type)).toEqual([
      "google_oauth",
      "apple_oauth",
      "wallet",
    ]);
    expect(extractLinkedOAuthProviders(user)).toEqual(["google", "apple"]);
  });
});
