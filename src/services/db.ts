import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

/** The database handle every service receives. The UI passes a per-request
 *  client (RLS applies as the signed-in user); the MCP server will do the same. */
export type Db = SupabaseClient<Database>;

export class ServiceError extends Error {
  constructor(
    message: string,
    readonly code: "not_found" | "invalid" | "db" | "not_configured" | "auth" | "conflict" = "db",
  ) {
    super(message);
    this.name = "ServiceError";
  }
}

/** Unwrap a supabase response, throwing a ServiceError on failure. */
export function unwrap<T>(res: { data: T; error: { message: string; code?: string } | null }): NonNullable<T> {
  if (res.error) {
    // PGRST116: .single() matched no rows
    if (res.error.code === "PGRST116") throw new ServiceError("Not found", "not_found");
    throw new ServiceError(res.error.message, "db");
  }
  if (res.data === null) throw new ServiceError("Not found", "not_found");
  return res.data as NonNullable<T>;
}

export const nowIso = () => new Date().toISOString();
