/**
 * The service layer: the only way the app reads or writes data.
 * UI (server components and actions) and, later, the MCP server both call
 * createServices(db) and nothing else. Components never touch the database.
 */
import type { Db } from "./db";
import { notesService } from "./notes";
import { tasksService } from "./tasks";
import { captureService } from "./capture";
import { calendarService, type CalendarSource } from "./calendar";

export function createServices(db: Db, opts: { calendarSources?: CalendarSource[] } = {}) {
  const notes = notesService(db);
  const tasks = tasksService(db);
  const capture = captureService(db, { notes, tasks });
  const calendar = calendarService(db, { tasks, sources: opts.calendarSources ?? [] });
  return { notes, tasks, capture, calendar };
}

export type Services = ReturnType<typeof createServices>;
export type { CalendarSource } from "./calendar";
export { ServiceError } from "./db";
export { parseCapture } from "./parse-capture";
export * from "./types";
