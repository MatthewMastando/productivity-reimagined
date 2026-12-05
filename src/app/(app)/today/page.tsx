import { NoteView } from "@/components/note-view";
import { getServices } from "@/lib/services";
import { getToday } from "@/lib/tz";
import { loadNote } from "../notes/load";

export default async function TodayPage() {
  const { services } = await getServices();
  const daily = await services.notes.getDailyNote(await getToday());
  const note = await loadNote(daily.id);
  return note ? <NoteView key={note.id} note={note} today /> : null;
}
