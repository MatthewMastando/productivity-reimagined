import { type Db, unwrap, nowIso, ServiceError } from "./db";
import { dateInTz, parts } from "@/lib/dates";
import { parseCapture } from "./parse-capture";
import type { NotesService } from "./notes";
import type { TasksService } from "./tasks";
import type { InboxItem, Note, Task } from "./types";

export function captureService(db: Db, deps: { notes: NotesService; tasks: TasksService }) {
  const svc = {
    /** Save raw text to the Inbox. Parsing happens when the item is processed. */
    async capture(rawText: string): Promise<InboxItem> {
      const text = rawText.trim();
      if (!text) throw new ServiceError("Nothing to capture", "invalid");
      return unwrap(await db.from("inbox_items").insert({ raw_text: text }).select("*").single());
    },

    async listInbox(limit = 100): Promise<InboxItem[]> {
      return unwrap(
        await db
          .from("inbox_items")
          .select("*")
          .is("processed_at", null)
          .order("captured_at", { ascending: false })
          .limit(limit),
      );
    },

    /** Turn an inbox item into a note or task. `as` overrides the parsed kind. */
    async process(id: string, as?: "note" | "task", opts: { tz?: string } = {}): Promise<{ note?: Note; task?: Task }> {
      const item = unwrap(await db.from("inbox_items").select("*").eq("id", id).single());
      if (item.processed_at) throw new ServiceError("Already processed", "invalid");
      // "@today" means the day it was captured, in the user's time zone.
      const captured = new Date(item.captured_at);
      const parsed = parseCapture(item.raw_text, opts.tz ? parts(dateInTz(captured, opts.tz)) : captured);
      const kind = as ?? parsed.kind;

      if (kind === "task") {
        const task = await deps.tasks.create({ title: parsed.text, dueDate: parsed.date });
        unwrap(
          await db.from("inbox_items").update({ processed_at: nowIso(), processed_task_id: task.id }).eq("id", id).select("id").single(),
        );
        return { task };
      }

      const [firstLine, ...rest] = parsed.text.split("\n");
      const note = await deps.notes.create({ title: firstLine.slice(0, 120), bodyMd: rest.join("\n"), tags: parsed.tags });
      unwrap(
        await db.from("inbox_items").update({ processed_at: nowIso(), processed_note_id: note.id }).eq("id", id).select("id").single(),
      );
      return { note };
    },

    async discard(id: string): Promise<void> {
      unwrap(await db.from("inbox_items").update({ processed_at: nowIso() }).eq("id", id).select("id").single());
    },
  };
  return svc;
}

export type CaptureService = ReturnType<typeof captureService>;
