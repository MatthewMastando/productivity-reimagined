/**
 * Runs a server action without letting a failure take the whole screen down.
 * Redirects (such as being sent to sign in) still go through.
 */
export async function attempt(fn: () => Promise<unknown>, onFail: () => void): Promise<void> {
  try {
    await fn();
  } catch (e) {
    const digest = (e as { digest?: unknown } | null)?.digest;
    if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) throw e;
    onFail();
  }
}
