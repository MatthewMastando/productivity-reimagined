/** Date helpers shared by server and client. Dates are YYYY-MM-DD strings in the user's time zone. */
export const DEFAULT_TZ = "America/New_York";

export function dateInTz(d: Date, tz: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  } catch {
    return new Intl.DateTimeFormat("en-CA", { timeZone: DEFAULT_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  }
}

/** A local Date at midnight on the given day. Use it as "now" when the day came from another time zone. */
export function parts(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(ymd: string, n: number): string {
  const d = parts(ymd);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** The Monday on or before the given day. */
export function weekStart(ymd: string): string {
  return addDays(ymd, -((parts(ymd).getDay() + 6) % 7));
}

export const formatLongDate = (ymd: string) =>
  parts(ymd).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
export const formatShortDate = (ymd: string) =>
  parts(ymd).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

/** "Today", "Tomorrow", "Overdue", a weekday within the week, else "Dec 11". */
export function dueLabel(ymd: string, today: string): string {
  if (ymd === today) return "Today";
  if (ymd < today) return "Overdue";
  if (ymd === addDays(today, 1)) return "Tomorrow";
  if (ymd <= addDays(today, 6)) return parts(ymd).toLocaleDateString("en-US", { weekday: "short" });
  return parts(ymd).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** 13.5 -> "1:30" */
export function fmtHour(h: number): string {
  const m = Math.round(h * 60);
  return `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, "0")}`;
}

/** 90 -> "1h 30m" */
export function fmtMin(min: number): string {
  const m = Math.max(0, Math.round(min));
  return m >= 60 ? (m % 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m / 60}h`) : `${m}m`;
}

export function relTime(iso: string, now: Date): string {
  const d = new Date(iso);
  const mins = Math.round((now.getTime() - d.getTime()) / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m ago`;
  if (mins < 60 * 24 && d.getDate() === now.getDate()) return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  if (mins < 60 * 24 * 7) return d.toLocaleDateString("en-US", { weekday: "short" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
