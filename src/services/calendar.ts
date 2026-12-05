import { type Db, unwrap, ServiceError } from "./db";
import type { TasksService } from "./tasks";
import type { CalendarEvent, DateRange, TimeBlock } from "./types";

/**
 * A pluggable calendar source. Google Calendar is the first;
 * Notion or others plug in the same way.
 */
export interface CalendarSource {
  readonly id: string;
  readonly kind: "google_calendar" | "notion" | "todoist";
  listEvents(range: DateRange): Promise<CalendarEvent[]>;
  /** One event, or null when it no longer exists. */
  getEvent(eventId: string): Promise<CalendarEvent | null>;
  /** `id` makes the call safe to repeat; `taskId` marks the event as a time block of ours. */
  createEvent(input: { id?: string; title: string; start: string; end: string; description?: string; taskId?: string }): Promise<CalendarEvent>;
  updateEvent(eventId: string, patch: { title?: string; start?: string; end?: string }): Promise<CalendarEvent>;
  deleteEvent(eventId: string): Promise<void>;
}

/** What the calendar views need: other events, our time blocks, and the state of the connection. */
export type CalendarView = {
  events: CalendarEvent[];
  blocks: TimeBlock[];
  /** none: nothing connected. reconnect: access was withdrawn. error: the source did not answer. */
  state: "none" | "connected" | "reconnect" | "error";
};

const ms = (iso: string) => new Date(iso).getTime();
/** A stable event id for a block, so sending it twice never makes two events. */
const eventIdFor = (blockId: string) => blockId.replace(/-/g, "");

export function calendarService(db: Db, deps: { tasks: TasksService; sources: () => Promise<CalendarSource[]> }) {
  /** Create the block's event in the source and remember the link. */
  async function push(source: CalendarSource, block: TimeBlock, title: string): Promise<TimeBlock> {
    const event = await source.createEvent({ id: eventIdFor(block.id), title, start: block.start_at, end: block.end_at, taskId: block.task_id });
    return unwrap(
      await db.from("time_blocks").update({ source_id: source.id, external_event_id: event.id }).eq("id", block.id).select("*").single(),
    );
  }
  /** The source that holds a block's event, if any. */
  async function sourceOf(block: TimeBlock): Promise<CalendarSource | undefined> {
    if (!block.external_event_id) return undefined;
    const sources = await deps.sources();
    return sources.find((s) => s.id === block.source_id) ?? (block.source_id ? undefined : sources[0]);
  }

  const svc = {
    /** Events across all connected sources, sorted by start. */
    async listEvents(range: DateRange): Promise<CalendarEvent[]> {
      const lists = await Promise.all((await deps.sources()).map((s) => s.listEvents(range)));
      return lists.flat().sort((a, b) => a.start.localeCompare(b.start));
    },

    async listTimeBlocks(range: DateRange): Promise<TimeBlock[]> {
      return unwrap(
        await db.from("time_blocks").select("*").lt("start_at", range.end).gt("end_at", range.start).order("start_at"),
      );
    },

    /**
     * Everything the calendar views show for a range. When a calendar is connected this
     * also brings time blocks in step with it: a block follows its event when the event was
     * moved or deleted there, and a block that never reached the calendar is sent now.
     */
    async load(range: DateRange): Promise<CalendarView> {
      const [source] = await deps.sources();
      if (!source) return { events: [], blocks: await svc.listTimeBlocks(range), state: "none" };
      let events: CalendarEvent[];
      let blocks: TimeBlock[];
      try {
        [events, blocks] = await Promise.all([source.listEvents(range), svc.listTimeBlocks(range)]);
      } catch (err) {
        const state = err instanceof ServiceError && err.code === "auth" ? "reconnect" : "error";
        if (state === "error") console.error("calendar.load", err);
        return { events: [], blocks: await svc.listTimeBlocks(range), state };
      }

      const ours = new Map(events.filter((e) => e.taskId).map((e) => [e.id, e]));
      const known = new Set(blocks.map((b) => b.external_event_id));
      const moved = [...ours.keys()].filter((id) => !known.has(id));
      if (moved.length) blocks.push(...unwrap(await db.from("time_blocks").select("*").in("external_event_id", moved)));

      const unsent = blocks.filter((b) => !b.external_event_id && ms(b.end_at) > Date.now()).slice(0, 10);
      const titles = new Map<string, string>();
      if (unsent.length) {
        const rows = unwrap(await db.from("tasks").select("id,title").in("id", unsent.map((b) => b.task_id)).is("deleted_at", null));
        for (const t of rows) titles.set(t.id, t.title);
      }

      const out: TimeBlock[] = [];
      for (let b of blocks) {
        try {
          if (!b.external_event_id) {
            const title = unsent.includes(b) ? titles.get(b.task_id) : undefined;
            out.push(title ? await push(source, b, title) : b);
            continue;
          }
          if (b.source_id && b.source_id !== source.id) {
            out.push(b);
            continue;
          }
          const event = ours.get(b.external_event_id) ?? (await source.getEvent(b.external_event_id));
          if (!event) {
            unwrap(await db.from("time_blocks").delete().eq("id", b.id).select("id"));
            continue;
          }
          const patch = {
            ...(!event.allDay && (ms(event.start) !== ms(b.start_at) || ms(event.end) !== ms(b.end_at)) && { start_at: event.start, end_at: event.end }),
            ...(!b.source_id && { source_id: source.id }),
          };
          if (Object.keys(patch).length) b = unwrap(await db.from("time_blocks").update(patch).eq("id", b.id).select("*").single());
          out.push(b);
        } catch (err) {
          console.error("calendar.load block", b.id, err);
          out.push(b);
        }
      }

      const linked = new Set(out.map((b) => b.external_event_id));
      return {
        events: events.filter((e) => !linked.has(e.id)),
        blocks: out.filter((b) => b.start_at < range.end && b.end_at > range.start).sort((a, b) => a.start_at.localeCompare(b.start_at)),
        state: "connected",
      };
    },

    /**
     * Put a task on the calendar: a linked time block, plus an event in the connected
     * calendar. If the calendar cannot be reached the block is kept and sent on the next load.
     */
    async scheduleTask(taskId: string, start: string, end: string): Promise<TimeBlock> {
      if (new Date(end) <= new Date(start)) throw new ServiceError("End must be after start", "invalid");
      const task = await deps.tasks.get(taskId);
      const block = unwrap(await db.from("time_blocks").insert({ task_id: taskId, start_at: start, end_at: end }).select("*").single());
      const [source] = await deps.sources().catch(() => []);
      if (!source) return block;
      try {
        return await push(source, block, task.title);
      } catch (err) {
        console.error("calendar.scheduleTask", err);
        return block;
      }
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
      if (new Date(end) <= new Date(start)) throw new ServiceError("End must be after start", "invalid");
      const block = unwrap(await db.from("time_blocks").select("*").eq("id", id).single());
      const source = await sourceOf(block);
      if (source && block.external_event_id) {
        try {
          await source.updateEvent(block.external_event_id, { start, end });
        } catch (err) {
          // The event was deleted in the calendar: put it back at the new time.
          if (!(err instanceof ServiceError && err.code === "not_found")) throw err;
          const task = await deps.tasks.get(block.task_id);
          await source.createEvent({ id: eventIdFor(block.id), title: task.title, start, end, taskId: block.task_id });
        }
      }
      return unwrap(
        await db.from("time_blocks").update({ start_at: start, end_at: end }).eq("id", id).select("*").single(),
      );
    },

    async unscheduleTimeBlock(id: string): Promise<void> {
      const block = unwrap(await db.from("time_blocks").select("*").eq("id", id).single());
      const source = await sourceOf(block);
      if (source && block.external_event_id) await source.deleteEvent(block.external_event_id);
      unwrap(await db.from("time_blocks").delete().eq("id", id).select("id"));
    },
  };
  return svc;
}

export type CalendarService = ReturnType<typeof calendarService>;
