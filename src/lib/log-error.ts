/**
 * Safe error logging: logs only error message (and stack in development).
 * Use instead of console.error("...", error) to avoid leaking sensitive data
 * or full stack traces in production.
 *
 * @see AGENTS.md § Logging policy
 */
/* eslint-disable no-console -- intentional error logging; this module is the designated logger */

const isDev = typeof import.meta !== "undefined" && (import.meta as { env?: { DEV?: boolean } }).env?.DEV === true;

/**
 * Logs an error with a context string. In development, includes stack trace;
 * in production, logs only the error message.
 */
export function logError(context: string, error: unknown): void {
  const message = error instanceof Error ? error.message : String(error);
  const stack = error instanceof Error ? error.stack : undefined;

  if (isDev && stack) {
    console.error(context, message, "\n", stack);
  } else {
    console.error(context, message);
  }
}
