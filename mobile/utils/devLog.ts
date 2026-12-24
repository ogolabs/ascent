type LogMeta = Record<string, unknown>;

const isDevMode = (): boolean =>
  typeof __DEV__ !== "undefined" && __DEV__;

function formatPrefix(scope: string, message: string): string {
  return `[Ascent:${scope}] ${message}`;
}

export function devLog(scope: string, message: string, data?: LogMeta): void {
  if (!isDevMode()) return;
  if (data !== undefined) {
    console.log(formatPrefix(scope, message), data);
    return;
  }
  console.log(formatPrefix(scope, message));
}

export function devWarn(scope: string, message: string, data?: LogMeta): void {
  if (!isDevMode()) return;
  if (data !== undefined) {
    console.warn(formatPrefix(scope, message), data);
    return;
  }
  console.warn(formatPrefix(scope, message));
}

export function devError(scope: string, message: string, data?: LogMeta): void {
  if (!isDevMode()) return;
  if (data !== undefined) {
    console.error(formatPrefix(scope, message), data);
    return;
  }
  console.error(formatPrefix(scope, message));
}
