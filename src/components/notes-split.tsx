"use client";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useTransition, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { createNoteAction } from "@/app/(app)/actions";
import { relTime } from "@/lib/dates";
import { useShell } from "./shell";

/** Note list on the left, the open note on the right. On a phone, one at a time. */
export function NotesSplit({ children }: { children: ReactNode }) {
  const { notes, folders, tags, now } = useShell();
  const { id } = useParams<{ id?: string }>();
  const q = useSearchParams();
  const folder = q.get("folder");
  const tag = q.get("tag");
  const tagIds = tag ? new Set(tags.find((t) => t.name === tag)?.noteIds) : null;
  const list = notes.filter((n) => (!folder || n.folderId === folder) && (!tagIds || tagIds.has(n.id)));
  const active = id ?? (list.find((n) => !n.isDaily) ?? list[0])?.id;
  const qs = q.toString() ? `?${q}` : "";
  const filter = folder ? folders.find((f) => f.id === folder)?.name : tag ? `#${tag}` : null;

  return (
    <div className={`split${id ? " open" : ""}`}>
      <nav className="nlist" aria-label="Notes">
        {filter && (
          <div className="nfilter">
            <span>{filter}</span>
            <Link href="/notes" className="pill">
              Show all
            </Link>
          </div>
        )}
        {list.map((n) => (
          <Link key={n.id} href={`/notes/${n.id}${qs}`} className={`ni${n.id === active ? " on" : ""}`} aria-current={n.id === active ? "page" : undefined}>
            <b>{n.title || "Untitled"}</b>
            <span suppressHydrationWarning>
              {n.isDaily ? "Daily note" : (folders.find((f) => f.id === n.folderId)?.name ?? "Note")}
              {now ? ` · ${relTime(n.updatedAt, now)}` : ""}
            </span>
          </Link>
        ))}
        {list.length === 0 && <div className="dim" style={{ padding: "10px 12px" }}>No notes here yet.</div>}
      </nav>
      <div className="npane">{children}</div>
    </div>
  );
}

export function NotesEmpty() {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  return (
    <div className="empty">
      <b>No notes yet</b>
      Capture a thought with C, or start a blank note.
      <div style={{ marginTop: 16, display: "flex", justifyContent: "center" }}>
        <button
          className="btn pri"
          disabled={busy}
          onClick={() => startTransition(async () => router.push(`/notes/${await createNoteAction()}`))}
        >
          <Plus size={14} strokeWidth={1.8} />
          New note
        </button>
      </div>
    </div>
  );
}
