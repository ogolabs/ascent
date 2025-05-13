import { createClient } from "@dynamic-labs/client";
import { ReactNativeExtension } from "@dynamic-labs/react-native-extension";
import { ViemExtension } from "@dynamic-labs/viem-extension";

export const dynamicClient = createClient({
  environmentId: "b492bb00-7840-4093-9018-47115f21e9e8",

  // Optional:
  appLogoUrl: "https://demo.dynamic.xyz/favicon-32x32.png",
  appName: "Ascent Wallet",
})
  .extend(
    ReactNativeExtension({ appOrigin: "" }),
  )
  .extend(ViemExtension());