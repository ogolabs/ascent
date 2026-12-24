import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

// Returns `server` during SSR/hydration and `client` once hydrated.
export function useClientOnlyValue<S, C>(server: S, client: C): S | C {
  return useSyncExternalStore<S | C>(
    emptySubscribe,
    () => client,
    () => server
  );
}
