import { ServiceError } from "./db";
import type { CalendarSource } from "./calendar";
import type { CalendarEvent, DateRange } from "./types";

export const GOOGLE_CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events";

export type GoogleConfig = {
  clientId: string;
  clientSecret: string;
  /** Overridable for tests. */
  apiBase?: string;
  tokenUrl?: string;
  fetch?: typeof fetch;
};

type GoogleEvent = {
  id: string;
  status?: string;
  summary?: string;
  htmlLink?: string;
  eventType?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  attendees?: { self?: boolean; responseStatus?: string }[];
  extendedProperties?: { private?: Record<string, string> };
};

/** Access tokens last about an hour; keep them per server instance. */
const tokens = new Map<string, { token: string; exp: number }>();

/** Google Calendar as a calendar source, acting on the person's primary calendar. */
export function googleCalendarSource(opts: { id: string; refreshToken: string; config: GoogleConfig }): CalendarSource {
  const { id, refreshToken, config } = opts;
  const doFetch = config.fetch ?? fetch;
  const base = `${config.apiBase ?? "https://www.googleapis.com/calendar/v3"}/calendars/primary/events`;

  async function accessToken(force = false): Promise<string> {
    const hit = tokens.get(id);
    if (!force && hit && hit.exp > Date.now() + 60_000) return hit.token;
    const res = await doFetch(config.tokenUrl ?? "https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    });
    const json = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error?: string };
    if (!res.ok || !json.access_token) {
      const revoked = res.status === 400 || res.status === 401;
      throw new ServiceError(`Google sign-in failed: ${json.error ?? res.status}`, revoked ? "auth" : "db");
    }
    tokens.set(id, { token: json.access_token, exp: Date.now() + (json.expires_in ?? 3600) * 1000 });
    return json.access_token;
  }

  async function call<T>(path: string, init: { method?: string; body?: unknown } = {}, retry = true): Promise<T> {
    const res = await doFetch(base + path, {
      method: init.method ?? "GET",
      headers: { authorization: `Bearer ${await accessToken()}`, ...(init.body ? { "content-type": "application/json" } : {}) },
      body: init.body ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
    });
    if (res.status === 401 && retry) {
      await accessToken(true);
      return call<T>(path, init, false);
    }
    if (res.status === 204) return undefined as T;
    const json = (await res.json().catch(() => ({}))) as { error?: { message?: string; status?: string } };
    if (res.ok) return json as T;
    const message = `Google Calendar: ${json.error?.message ?? res.status}`;
    if (res.status === 404 || res.status === 410) throw new ServiceError(message, "not_found");
    if (res.status === 409) throw new ServiceError(message, "conflict");
    if (res.status === 401 || (res.status === 403 && /scope|permission/i.test(`${json.error?.status} ${json.error?.message}`)))
      throw new ServiceError(message, "auth");
    throw new ServiceError(message, "db");
  }

  const toEvent = (e: GoogleEvent): CalendarEvent => ({
    id: e.id,
    sourceId: id,
    title: e.summary?.trim() || "(No title)",
    start: e.start?.dateTime ?? e.start?.date ?? "",
    end: e.end?.dateTime ?? e.end?.date ?? "",
    allDay: !e.start?.dateTime,
    taskId: e.extendedProperties?.private?.taskId,
    url: e.htmlLink,
  });
  const visible = (e: GoogleEvent) =>
    e.status !== "cancelled" &&
    e.eventType !== "workingLocation" &&
    !!(e.start?.dateTime ?? e.start?.date) &&
    !e.attendees?.some((a) => a.self && a.responseStatus === "declined");
  const times = (p: { start?: string; end?: string }) => ({
    ...(p.start && { start: { dateTime: p.start } }),
    ...(p.end && { end: { dateTime: p.end } }),
  });

  const source: CalendarSource = {
    id,
    kind: "google_calendar",

    async listEvents(range: DateRange) {
      const out: CalendarEvent[] = [];
      let pageToken: string | undefined;
      for (let page = 0; page < 5; page++) {
        const q = new URLSearchParams({ timeMin: range.start, timeMax: range.end, singleEvents: "true", orderBy: "startTime", maxResults: "250" });
        if (pageToken) q.set("pageToken", pageToken);
        const res = await call<{ items?: GoogleEvent[]; nextPageToken?: string }>(`?${q}`);
        out.push(...(res.items ?? []).filter(visible).map(toEvent));
        pageToken = res.nextPageToken;
        if (!pageToken) break;
      }
      return out;
    },

    async getEvent(eventId) {
      try {
        const e = await call<GoogleEvent>(`/${encodeURIComponent(eventId)}`);
        return e.status === "cancelled" ? null : toEvent(e);
      } catch (err) {
        if (err instanceof ServiceError && err.code === "not_found") return null;
        throw err;
      }
    },

    async createEvent(input) {
      const body = {
        ...(input.id && { id: input.id }),
        summary: input.title,
        description: input.description,
        ...times(input),
        ...(input.taskId && { extendedProperties: { private: { taskId: input.taskId } } }),
      };
      try {
        return toEvent(await call<GoogleEvent>("", { method: "POST", body }));
      } catch (err) {
        // The id is already taken: this block was sent before. Bring that event up to date instead.
        if (input.id && err instanceof ServiceError && err.code === "conflict")
          return toEvent(await call<GoogleEvent>(`/${input.id}`, { method: "PATCH", body: { ...body, id: undefined, status: "confirmed" } }));
        throw err;
      }
    },

    async updateEvent(eventId, patch) {
      const body = { ...(patch.title && { summary: patch.title }), ...times(patch) };
      return toEvent(await call<GoogleEvent>(`/${encodeURIComponent(eventId)}`, { method: "PATCH", body }));
    },

    async deleteEvent(eventId) {
      try {
        await call<void>(`/${encodeURIComponent(eventId)}`, { method: "DELETE" });
      } catch (err) {
        if (!(err instanceof ServiceError && err.code === "not_found")) throw err;
      }
    },
  };
  return source;
}
