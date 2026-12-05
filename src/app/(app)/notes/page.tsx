import { NoteView } from "@/components/note-view";
import { NotesEmpty } from "@/components/notes-split";
import { getServices } from "@/lib/services";
import { loadNote } from "./load";

/** Opens the most recent note that matches the folder or tag filter. */
export default async function NotesPage({ searchParams }: { searchParams: Promise<{ folder?: string; tag?: string }> }) {
  const { folder, tag } = await searchParams;
  const { services } = await getServices();
  let notes = await services.notes.list(folder ? { folderId: folder } : {});
  if (tag) {
    const ids = new Set((await services.notes.listTags()).find((t) => t.name === tag)?.noteIds);
    notes = notes.filter((n) => ids.has(n.id));
  }
  const first = notes.find((n) => !n.is_daily) ?? notes[0];
  const note = first ? await loadNote(first.id) : null;
  return note ? <NoteView key={note.id} note={note} /> : <NotesEmpty />;
}
