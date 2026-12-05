import { Suspense } from "react";
import { NotesSplit } from "@/components/notes-split";

export default function NotesLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense>
      <NotesSplit>{children}</NotesSplit>
    </Suspense>
  );
}
