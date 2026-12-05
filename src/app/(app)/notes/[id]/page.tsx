import { notFound } from "next/navigation";
import { NoteView } from "@/components/note-view";
import { loadNote } from "../load";

export default async function NotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const note = await loadNote(id);
  if (!note) notFound();
  return <NoteView key={note.id} note={note} />;
}
