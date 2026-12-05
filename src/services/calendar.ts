import { type Db, unwrap, ServiceError } from "./db";
import type { TasksService } from "./tasks";
import type { CalendarEvent, DateRange, TimeBlock } from "./types";

/**
 * A pluggable calendar source. Google Calendar is the first (weeks 4 to 5);
 * Notion or others plug in the same way.
 */
export interface CalendarSource {
  readonly id: string;
  readonly kind: "google_calendar" | "notion" | "todoist";
  listEvents(range: DateRange): Promise<CalendarEvent[]>;
  createEvent(input: { title: string; start: string; end: string; description?: string }): Promise<CalendarEvent>;
  updateEvent(eventId: string, patch: { title?: string; start?: string; end?: string }): Promise<CalendarEvent>;
  deleteEvent(eventId: string): Promise<void>;
  /** Incremental sync. Returns the next sync token. */
  sync?(syncToken: string | null): Promise<string | null>;
}

export function calendarService(db: Db, deps: { tasks: TasksService; sources: CalendarSource[] }) {
  const svc = {
    /** Events across all connected sources, sorted by start. */
    async listEvents(range: DateRange): Promise<CalendarEvent[]> {
      const lists = await Promise.all(deps.sources.map((s) => s.listEvents(range)));
      return lists.flat().sort((a, b) => a.start.localeCompare(b.start));
    },

    async listTimeBlocks(range: DateRange): Promise<TimeBlock[]> {
      return unwrap(
        await db.from("time_blocks").select("*").lt("start_at", range.end).gt("end_at", range.start).order("start_at"),
      );
    },

    /**
     * Put a task on the calendar: a linked time block, plus an event in the
     * primary source when a calendar is connected.
     */
    async scheduleTask(taskId: string, start: string, end: string): Promise<TimeBlock> {
      if (new Date(end) <= new Date(start)) throw new ServiceError("End must be after start", "invalid");
      const task = await deps.tasks.get(taskId);
      const source = deps.sources[0];
      const event = source
        ? await source.createEvent({ title: task.title, start, end, description: task.notes_md || undefined })
        : null;
      return unwrap(
        await db
          .from("time_blocks")
          .insert({
            task_id: taskId,
            source_id: source?.id ?? null,
            external_event_id: event?.id ?? null,
            start_at: start,
            end_at: end,
          })
          .select("*")
          .single(),
      );
    },

    /** Schedule a task, or move its existing time block. */
    async planTask(taskId: string, start: string, end: string): Promise<TimeBlock> {
      const existing = unwrap(await db.from("time_blocks").select("*").eq("task_id", taskId).limit(1));
      if (existing[0]) return svc.moveTimeBlock(existing[0].id, start, end);
      return svc.scheduleTask(taskId, start, end);
    },

    /** Remove every time block for a task. */
    async unplanTask(taskId: string): Promise<void> {
      const rows = unwrap(await db.from("time_blocks").select("id").eq("task_id", taskId));
      for (const r of rows) await svc.unscheduleTimeBlock(r.id);
    },

    async moveTimeBlock(id: string, start: string, end: string): Promise<TimeBlock> {
      const block = unwrap(await db.from("time_blocks").select("*").eq("id", id).single());
      const source = deps.sources.find((s) => s.id === block.source_id);
      if (source && block.external_event_id) await source.updateEvent(block.external_event_id, { start, end });
      return unwrap(
        await db.from("time_blocks").update({ start_at: start, end_at: end }).eq("id", id).select("*").single(),
      );
    },

    async unscheduleTimeBlock(id: string): Promise<void> {
      const block = unwrap(await db.from("time_blocks").select("*").eq("id", id).single());
      const source = deps.sources.find((s) => s.id === block.source_id);
      if (source && block.external_event_id) await source.deleteEvent(block.external_event_id);
      unwrap(await db.from("time_blocks").delete().eq("id", id).select("id"));
    },
  };
  return svc;
}

export type CalendarService = ReturnType<typeof calendarService>;
