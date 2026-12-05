import { type Db, unwrap, ServiceError, nowIso } from "./db";
import type { CalendarSource } from "./calendar";
import { googleCalendarSource, type GoogleConfig } from "./google-calendar";
import { seal, unseal } from "./secret-box";
import type { Source } from "./types";

/** Connected outside sources. Google Calendar is the only one so far. */
export function sourcesService(db: Db, deps: { google?: GoogleConfig }) {
  let cached: Promise<CalendarSource[]> | null = null;

  const svc = {
    /** Whether this deployment can connect Google Calendar at all. */
    googleAvailable: Boolean(deps.google),

    async getGoogle(): Promise<Source | null> {
      const rows = unwrap(await db.from("sources").select("*").eq("kind", "google_calendar").order("created_at").limit(1));
      return rows[0] ?? null;
    },

    /** Store the refresh token Google returned at sign-in, encrypted. */
    async connectGoogle(refreshToken: string): Promise<Source> {
      if (!deps.google) throw new ServiceError("Google Calendar is not set up", "not_configured");
      const credentials_ref = seal(refreshToken, deps.google.clientSecret);
      const existing = await svc.getGoogle();
      cached = null;
      if (existing)
        return unwrap(await db.from("sources").update({ credentials_ref, updated_at: nowIso() }).eq("id", existing.id).select("*").single());
      return unwrap(await db.from("sources").insert({ kind: "google_calendar", credentials_ref }).select("*").single());
    },

    /** Forget the connection. Events already in Google Calendar stay there. */
    async disconnectGoogle(): Promise<void> {
      cached = null;
      unwrap(await db.from("sources").delete().eq("kind", "google_calendar").select("id"));
    },

    /** The calendar sources to read and write, resolved once per request. */
    calendarSources(): Promise<CalendarSource[]> {
      cached ??= (async () => {
        const google = deps.google;
        if (!google) return [];
        const row = await svc.getGoogle();
        const refreshToken = row?.credentials_ref ? unseal(row.credentials_ref, google.clientSecret) : null;
        return row && refreshToken ? [googleCalendarSource({ id: row.id, refreshToken, config: google })] : [];
      })();
      return cached;
    },
  };
  return svc;
}

export type SourcesService = ReturnType<typeof sourcesService>;
