import { type Db, unwrap, nowIso } from "./db";
import type { Task, TaskStatus } from "./types";

export type ListTasksInput = {
  status?: TaskStatus;
  /** Inclusive, YYYY-MM-DD. */
  dueOnOrBefore?: string;
  noteId?: string;
  limit?: number;
};
export type CreateTaskInput = {
  title: string;
  notesMd?: string;
  dueDate?: string | null;
  estimateMin?: number | null;
  noteId?: string | null;
};
export type UpdateTaskInput = Partial<CreateTaskInput> & { status?: TaskStatus };

export function tasksService(db: Db) {
  const svc = {
    async list(opts: ListTasksInput = {}): Promise<Task[]> {
      let q = db.from("tasks").select("*").is("deleted_at", null);
      if (opts.status) q = q.eq("status", opts.status);
      if (opts.dueOnOrBefore) q = q.lte("due_date", opts.dueOnOrBefore);
      if (opts.noteId) q = q.eq("note_id", opts.noteId);
      return unwrap(
        await q
          .order("due_date", { ascending: true, nullsFirst: false })
          .order("sort_order")
          .limit(opts.limit ?? 200),
      );
    },

    async get(id: string): Promise<Task> {
      return unwrap(await db.from("tasks").select("*").eq("id", id).is("deleted_at", null).single());
    },

    async create(input: CreateTaskInput): Promise<Task> {
      return unwrap(
        await db
          .from("tasks")
          .insert({
            title: input.title.trim(),
            notes_md: input.notesMd ?? "",
            due_date: input.dueDate ?? null,
            estimate_min: input.estimateMin ?? null,
            note_id: input.noteId ?? null,
          })
          .select("*")
          .single(),
      );
    },

    async update(id: string, patch: UpdateTaskInput): Promise<Task> {
      return unwrap(
        await db
          .from("tasks")
          .update({
            ...(patch.title !== undefined && { title: patch.title.trim() }),
            ...(patch.notesMd !== undefined && { notes_md: patch.notesMd }),
            ...(patch.dueDate !== undefined && { due_date: patch.dueDate }),
            ...(patch.estimateMin !== undefined && { estimate_min: patch.estimateMin }),
            ...(patch.noteId !== undefined && { note_id: patch.noteId }),
            ...(patch.status !== undefined && {
              status: patch.status,
              completed_at: patch.status === "done" ? nowIso() : null,
            }),
          })
          .eq("id", id)
          .select("*")
          .single(),
      );
    },

    complete: (id: string) => svc.update(id, { status: "done" }),
    reopen: (id: string) => svc.update(id, { status: "open" }),

    /** Soft delete. */
    async trash(id: string): Promise<void> {
      unwrap(await db.from("tasks").update({ deleted_at: nowIso() }).eq("id", id).select("id").single());
    },
  };
  return svc;
}

export type TasksService = ReturnType<typeof tasksService>;
