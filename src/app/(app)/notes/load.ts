import "server-only";
import { formatLongDate, formatShortDate } from "@/lib/dates";
import { getServices } from "@/lib/services";
import type { NoteData } from "@/components/note-view";

/** Everything the note page shows, or null when the note is gone. */
export async function loadNote(id: string): Promise<NoteData | null> {
  const { services } = await getServices();
  const note = await services.notes.get(id).catch(() => null);
  if (!note) return null;
  const [tags, backlinks] = await Promise.all([services.notes.getTags(id), services.notes.listBacklinks(id)]);
  return {
    id: note.id,
    title: note.is_daily && note.daily_date ? formatLongDate(note.daily_date) : note.title,
    bodyMd: note.body_md,
    daily: note.is_daily,
    folderId: note.folder_id,
    updatedAt: note.updated_at,
    tags,
    backlinks: backlinks.map((b) => ({ id: b.id, title: (b.is_daily && b.daily_date ? formatShortDate(b.daily_date) : b.title) || "Untitled" })),
  };
}
