"use server";
import { revalidatePath } from "next/cache";
import { getServices } from "@/lib/services";
import { parts } from "@/lib/dates";
import { parseCapture } from "@/services/parse-capture";
import { getToday, getTz } from "@/lib/tz";

const refresh = () => revalidatePath("/", "layout");

/** Save a thought to the Inbox. With `direct`, file it straight away as the note or task it parses to. */
export async function captureAction(text: string, direct = false) {
  const { services } = await getServices();
  const item = await services.capture.capture(text);
  if (direct) await services.capture.process(item.id, undefined, { tz: await getTz() });
  refresh();
}

export async function fileInboxAction(id: string, as: "note" | "task" | "discard") {
  const { services } = await getServices();
  if (as === "discard") await services.capture.discard(id);
  else await services.capture.process(id, as, { tz: await getTz() });
  refresh();
}

export async function toggleTaskAction(id: string, done: boolean) {
  const { services } = await getServices();
  if (done) await services.tasks.complete(id);
  else await services.tasks.reopen(id);
  refresh();
}

/** Add a task. The text takes the capture syntax, so "Call Sam @fri" sets a date. */
export async function addTaskAction(text: string, opts: { noteId?: string; dueToday?: boolean } = {}) {
  const { services } = await getServices();
  const today = await getToday();
  const parsed = parseCapture(text, parts(today));
  if (!parsed.text) return;
  await services.tasks.create({
    title: parsed.text,
    noteId: opts.noteId ?? null,
    dueDate: parsed.date ?? (opts.dueToday ? today : null),
  });
  refresh();
}

export async function planTaskAction(taskId: string, start: string, end: string) {
  const { services } = await getServices();
  await services.calendar.planTask(taskId, start, end);
  refresh();
}

export async function disconnectCalendarAction() {
  const { services } = await getServices();
  await services.sources.disconnectGoogle();
  refresh();
}

export async function unplanTaskAction(taskId: string) {
  const { services } = await getServices();
  await services.calendar.unplanTask(taskId);
  refresh();
}

/** Autosave. Title changes refresh lists; body changes stay quiet so typing is never interrupted. */
export async function saveNoteAction(id: string, patch: { title?: string; bodyMd?: string }): Promise<string> {
  const { services } = await getServices();
  const note = await services.notes.update(id, patch);
  if (patch.title !== undefined) refresh();
  return note.updated_at;
}

export async function createNoteAction(): Promise<string> {
  const { services } = await getServices();
  const note = await services.notes.create({ title: "" });
  refresh();
  return note.id;
}

export async function trashNoteAction(id: string) {
  const { services } = await getServices();
  await services.notes.trash(id);
  refresh();
}

export async function restoreNoteAction(id: string) {
  const { services } = await getServices();
  await services.notes.restore(id);
  refresh();
}

/** Resolve a [[Title]] link to a note id, creating the note when it does not exist yet. */
export async function openLinkAction(title: string): Promise<string> {
  const { services } = await getServices();
  const found = await services.notes.findByTitle(title);
  if (found) return found.id;
  const note = await services.notes.create({ title: title.trim() });
  refresh();
  return note.id;
}

export async function searchNotesAction(query: string): Promise<{ id: string; title: string }[]> {
  const { services } = await getServices();
  const rows = await services.notes.search(query, 8);
  return rows.map((n) => ({ id: n.id, title: n.title || (n.is_daily ? (n.daily_date ?? "") : "Untitled") }));
}
