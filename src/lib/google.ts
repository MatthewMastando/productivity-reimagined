import "server-only";
import type { GoogleConfig } from "@/services";

/** Google OAuth client settings. Calendar stays off until both are set. */
export function googleConfig(): GoogleConfig | undefined {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return undefined;
  return { clientId, clientSecret, apiBase: process.env.GOOGLE_API_BASE || undefined, tokenUrl: process.env.GOOGLE_TOKEN_URL || undefined };
}
