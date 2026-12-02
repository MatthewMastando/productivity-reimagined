/**
 * Parses quick-capture text. Pure, so it is easy to test and reuse (UI, MCP).
 *
 *   "[] call dentist @tomorrow #health"  -> task, due tomorrow, tag "health"
 *   "idea for the blog #writing"         -> note, tag "writing"
 *
 * Supported:
 *   []  or [ ] at the start  -> task
 *   #tag                     -> tag (letters, digits, - _ /)
 *   @today @tomorrow @mon..@sun @2026-12-05 -> date (next occurrence for weekdays)
 */
export type ParsedCapture = {
  kind: "note" | "task";
  /** Text with the markers removed and whitespace tidied. */
  text: string;
  tags: string[];
  /** YYYY-MM-DD, or null when no date was given. */
  date: string | null;
};

const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

export function toDateString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function resolveDate(token: string, now: Date): string | null {
  const t = token.toLowerCase();
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (t === "today") return toDateString(base);
  if (t === "tomorrow" || t === "tmr") {
    base.setDate(base.getDate() + 1);
    return toDateString(base);
  }
  const wd = WEEKDAYS.findIndex((w) => t === w || (t.length > 3 && w === t.slice(0, 3) && /^[a-z]+day$/.test(t)));
  if (wd >= 0) {
    const diff = (wd - base.getDay() + 7) % 7 || 7; // always the next one, never today
    base.setDate(base.getDate() + diff);
    return toDateString(base);
  }
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (iso) {
    const d = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    if (d.getMonth() === Number(iso[2]) - 1) return toDateString(d);
  }
  return null;
}

export function parseCapture(raw: string, now: Date = new Date()): ParsedCapture {
  let text = raw.trim();
  let kind: ParsedCapture["kind"] = "note";

  const taskPrefix = /^\[\s?\]\s*/;
  if (taskPrefix.test(text)) {
    kind = "task";
    text = text.replace(taskPrefix, "");
  }

  const tags: string[] = [];
  text = text.replace(/(^|\s)#([\p{L}\p{N}_\-/]+)/gu, (_m, pre: string, tag: string) => {
    const t = tag.toLowerCase();
    if (!tags.includes(t)) tags.push(t);
    return pre;
  });

  let date: string | null = null;
  text = text.replace(/(^|\s)@([\w-]+)/g, (m, pre: string, token: string) => {
    const d = resolveDate(token, now);
    if (!d) return m; // not a date: leave it (e.g. @someone)
    date ??= d;
    return pre;
  });

  return { kind, text: text.replace(/\s+/g, " ").trim(), tags, date };
}
