/**
 * The service layer: the only way the app reads or writes data.
 * UI (server components and actions) and, later, the MCP server both call
 * createServices(db) and nothing else. Components never touch the database.
 */
import type { Db } from "./db";
import { notesService } from "./notes";
import { tasksService } from "./tasks";
import { captureService } from "./capture";
import { calendarService } from "./calendar";
import { sourcesService } from "./sources";
import type { GoogleConfig } from "./google-calendar";

export function createServices(db: Db, opts: { google?: GoogleConfig } = {}) {
  const notes = notesService(db);
  const tasks = tasksService(db);
  const capture = captureService(db, { notes, tasks });
  const sources = sourcesService(db, { google: opts.google });
  const calendar = calendarService(db, { tasks, sources: sources.calendarSources });
  return { notes, tasks, capture, sources, calendar };
}

export type Services = ReturnType<typeof createServices>;
export type { CalendarSource, CalendarView } from "./calendar";
export { GOOGLE_CALENDAR_SCOPE, type GoogleConfig } from "./google-calendar";
export { ServiceError } from "./db";
export { parseCapture } from "./parse-capture";
export * from "./types";
