import Constants from "expo-constants";
import { NativeModules, Platform } from "react-native";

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

export interface ResolveDevApiUrlOptions {
  devHost?: string | null;
  isDev?: boolean;
  platformOs?: string;
  isDevice?: boolean;
}

function isLoopbackHost(hostname: string): boolean {
  return (
    hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1"
  );
}

function extractHost(rawHostOrUrl?: string | null): string {
  const trimmed = rawHostOrUrl?.trim() ?? "";
  if (!trimmed) {
    return "";
  }
  if (trimmed.includes("://")) {
    try {
      return new URL(trimmed).hostname;
    } catch {
      return "";
    }
  }
  return trimmed.split(":")[0]?.trim() ?? "";
}

function getMetroHost(): string {
  const fromExpoConfig = extractHost(Constants.expoConfig?.hostUri);
  if (fromExpoConfig && !isLoopbackHost(fromExpoConfig)) {
    return fromExpoConfig;
  }

  const scriptUrl = (
    NativeModules as { SourceCode?: { scriptURL?: string } } | undefined
  )?.SourceCode?.scriptURL;
  const fromScriptUrl = extractHost(scriptUrl);
  if (fromScriptUrl && !isLoopbackHost(fromScriptUrl)) {
    return fromScriptUrl;
  }

  return "";
}

export function resolveDevApiUrl(
  rawUrl: string,
  options?: ResolveDevApiUrlOptions
): string {
  const cleanUrl = rawUrl.trim().replace(/\/+$/, "");
  if (!cleanUrl) {
    return "";
  }

  const isDev =
    options?.isDev ?? (typeof __DEV__ !== "undefined" && __DEV__);
  if (!isDev) {
    return cleanUrl;
  }

  let parsed: URL;
  try {
    parsed = new URL(cleanUrl);
  } catch {
    return cleanUrl;
  }

  if (!isLoopbackHost(parsed.hostname)) {
    return cleanUrl;
  }

  const metroHost =
    options?.devHost !== undefined ? extractHost(options.devHost) : getMetroHost();
  if (metroHost && !isLoopbackHost(metroHost)) {
    parsed.hostname = metroHost;
    return parsed.toString().replace(/\/+$/, "");
  }

  const platformOs = options?.platformOs ?? Platform.OS;
  const isDevice = options?.isDevice ?? Constants.isDevice;
  if (platformOs === "android" && isDevice === false) {
    parsed.hostname = "10.0.2.2";
    return parsed.toString().replace(/\/+$/, "");
  }

  return cleanUrl;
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
  const apiUrl = resolveDevApiUrl(
    env?.apiUrl ?? process.env.EXPO_PUBLIC_API_URL ?? ""
  );

  return {
    publishableKey,
    shieldPublishableKey,
    apiUrl,
    encryptionSessionEndpoint: getEncryptionSessionEndpoint(apiUrl),
    isConfigured: Boolean(publishableKey && shieldPublishableKey),
  };
}
