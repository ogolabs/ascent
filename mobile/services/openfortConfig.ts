export interface OpenfortEnvInput {
  publishableKey?: string;
  shieldPublishableKey?: string;
  apiUrl?: string;
}

export interface OpenfortAppConfig {
  publishableKey: string;
  shieldPublishableKey: string;
  apiUrl: string;
  encryptionSessionEndpoint: string;
  isConfigured: boolean;
}

export function getEncryptionSessionEndpoint(apiUrl: string): string {
  const cleanUrl = apiUrl.trim().replace(/\/+$/, "");
  if (!cleanUrl) {
    return "";
  }
  return `${cleanUrl}/openfort-shield/encryption-session`;
}

export function isOpenfortConfigured(env?: OpenfortEnvInput): boolean {
  const publishableKey = (
    env?.publishableKey ??
    process.env.EXPO_PUBLIC_OPENFORT_PUBLISHABLE_KEY ??
    ""
  ).trim();
  const shieldPublishableKey = (
    env?.shieldPublishableKey ??
    process.env.EXPO_PUBLIC_OPENFORT_SHIELD_PUBLISHABLE_KEY ??
    ""
  ).trim();

  return Boolean(publishableKey && shieldPublishableKey);
}

export function getOpenfortConfig(env?: OpenfortEnvInput): OpenfortAppConfig {
  const publishableKey = (
    env?.publishableKey ??
    process.env.EXPO_PUBLIC_OPENFORT_PUBLISHABLE_KEY ??
    ""
  ).trim();
  const shieldPublishableKey = (
    env?.shieldPublishableKey ??
    process.env.EXPO_PUBLIC_OPENFORT_SHIELD_PUBLISHABLE_KEY ??
    ""
  ).trim();
  const apiUrl = (env?.apiUrl ?? process.env.EXPO_PUBLIC_API_URL ?? "")
    .trim()
    .replace(/\/+$/, "");

  return {
    publishableKey,
    shieldPublishableKey,
    apiUrl,
    encryptionSessionEndpoint: getEncryptionSessionEndpoint(apiUrl),
    isConfigured: Boolean(publishableKey && shieldPublishableKey),
  };
}
