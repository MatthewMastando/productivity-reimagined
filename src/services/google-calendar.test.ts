import { describe, expect, it } from "vitest";
import { googleCalendarSource } from "./google-calendar";
import { seal, unseal } from "./secret-box";

type Call = { url: string; method: string; body?: Record<string, unknown> };

/** A tiny stand-in for Google: a token endpoint and scripted event responses. */
function fake(respond: (c: Call) => { status?: number; json?: unknown }) {
  const calls: Call[] = [];
  const doFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url === "https://token.test") return Response.json({ access_token: "at", expires_in: 3600 });
    const call = { url, method: init?.method ?? "GET", body: init?.body ? JSON.parse(String(init.body)) : undefined };
    calls.push(call);
    const { status = 200, json = {} } = respond(call);
    return status === 204 ? new Response(null, { status }) : Response.json(json, { status });
  }) as typeof fetch;
  const source = googleCalendarSource({
    id: `src-${Math.random()}`,
    refreshToken: "rt",
    config: { clientId: "id", clientSecret: "secret", apiBase: "https://api.test", tokenUrl: "https://token.test", fetch: doFetch },
  });
  return { source, calls };
}

describe("google calendar source", () => {
  it("lists timed and all-day events and leaves out cancelled and declined ones", async () => {
    const { source, calls } = fake(() => ({
      json: {
        items: [
          { id: "a", summary: "Standup", start: { dateTime: "2026-12-07T15:00:00Z" }, end: { dateTime: "2026-12-07T15:30:00Z" } },
          { id: "b", summary: "Holiday", start: { date: "2026-12-07" }, end: { date: "2026-12-08" } },
          { id: "c", status: "cancelled", start: { dateTime: "2026-12-07T16:00:00Z" }, end: { dateTime: "2026-12-07T17:00:00Z" } },
          { id: "d", summary: "Skipped", start: { dateTime: "2026-12-07T18:00:00Z" }, end: { dateTime: "2026-12-07T19:00:00Z" }, attendees: [{ self: true, responseStatus: "declined" }] },
          { id: "e", start: { dateTime: "2026-12-07T20:00:00Z" }, end: { dateTime: "2026-12-07T21:00:00Z" }, extendedProperties: { private: { taskId: "t1" } } },
        ],
      },
    }));
    const events = await source.listEvents({ start: "2026-12-07T00:00:00Z", end: "2026-12-08T00:00:00Z" });
    expect(events.map((e) => e.id)).toEqual(["a", "b", "e"]);
    expect(events[0]).toMatchObject({ title: "Standup", allDay: false, start: "2026-12-07T15:00:00Z" });
    expect(events[1].allDay).toBe(true);
    expect(events[2]).toMatchObject({ title: "(No title)", taskId: "t1" });
    expect(calls[0].url).toContain("singleEvents=true");
  });

  it("creates a time block event that carries the task, and updates it if it was already sent", async () => {
    const { source, calls } = fake((c) =>
      c.method === "POST"
        ? { status: 409, json: { error: { message: "The requested identifier already exists." } } }
        : { json: { id: "blk1", summary: "Write memo", start: { dateTime: "2026-12-07T15:00:00Z" }, end: { dateTime: "2026-12-07T16:00:00Z" } } },
    );
    const event = await source.createEvent({ id: "blk1", title: "Write memo", start: "2026-12-07T15:00:00Z", end: "2026-12-07T16:00:00Z", taskId: "t1" });
    expect(event.id).toBe("blk1");
    expect(calls[0].body).toMatchObject({ id: "blk1", summary: "Write memo", extendedProperties: { private: { taskId: "t1" } } });
    expect(calls[1]).toMatchObject({ method: "PATCH", url: "https://api.test/calendars/primary/events/blk1" });
    expect(calls[1].body).toMatchObject({ status: "confirmed" });
  });

  it("treats a missing event as gone", async () => {
    const { source } = fake(() => ({ status: 404, json: { error: { message: "Not Found" } } }));
    expect(await source.getEvent("x")).toBeNull();
    await expect(source.deleteEvent("x")).resolves.toBeUndefined();
    await expect(source.updateEvent("x", { start: "2026-12-07T15:00:00Z" })).rejects.toMatchObject({ code: "not_found" });
  });

  it("reports withdrawn access so the app can ask to reconnect", async () => {
    const { source } = fake(() => ({ status: 403, json: { error: { status: "PERMISSION_DENIED", message: "Request had insufficient authentication scopes." } } }));
    await expect(source.listEvents({ start: "a", end: "b" })).rejects.toMatchObject({ code: "auth" });
  });
});

describe("secret box", () => {
  it("round-trips and rejects the wrong secret", () => {
    const sealed = seal("refresh-token", "s1");
    expect(sealed).not.toContain("refresh-token");
    expect(unseal(sealed, "s1")).toBe("refresh-token");
    expect(unseal(sealed, "s2")).toBeNull();
    expect(unseal("plain", "s1")).toBeNull();
  });
});
