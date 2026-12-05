"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { ChevronLeft, Folder, Link2, Trash2 } from "lucide-react";
import { openLinkAction, restoreNoteAction, saveNoteAction, trashNoteAction } from "@/app/(app)/actions";
import { dateInTz, fmtHour, fmtMin, relTime } from "@/lib/dates";
import { AddTask } from "./add-task";
import { Editor } from "./editor";
import { TaskRow, useShell, type TaskLite } from "./shell";

export type NoteData = {
  id: string;
  title: string;
  bodyMd: string;
  daily: boolean;
  folderId: string | null;
  updatedAt: string;
  tags: string[];
  backlinks: { id: string; title: string }[];
};

/**
 * What this browser last wrote for each note. Going back can show an older copy of the page;
 * when ours is newer, the editor opens with it so an old copy is never saved over new text.
 */
const drafts = new Map<string, { title?: string; bodyMd?: string; savedAt?: string; dirty: boolean }>();

export function NoteView({ note, today: isToday }: { note: NoteData; today?: boolean }) {
  const router = useRouter();
  const { tasks, folders, today, now, toast, planned } = useShell();
  const [, startTransition] = useTransition();

  const [first] = useState(() => {
    const d = drafts.get(note.id);
    const newer = d && (d.dirty || (d.savedAt && Date.parse(d.savedAt) > Date.parse(note.updatedAt)));
    return newer ? { title: d.title ?? note.title, bodyMd: d.bodyMd ?? note.bodyMd } : { title: note.title, bodyMd: note.bodyMd };
  });
  const [status, setStatus] = useState<"saved" | "saving" | "error">("saved");
  const [savedAt, setSavedAt] = useState(note.updatedAt);
  const pending = useRef<{ title?: string; bodyMd?: string }>({});
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const bodyRef = useRef<HTMLDivElement>(null);

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    const patch = pending.current;
    if (patch.title === undefined && patch.bodyMd === undefined) return;
    pending.current = {};
    try {
      const at = await saveNoteAction(note.id, patch);
      const d = drafts.get(note.id);
      if (d) {
        d.savedAt = at;
        d.dirty = pending.current.title !== undefined || pending.current.bodyMd !== undefined;
      }
      setSavedAt(at);
      setStatus("saved");
    } catch {
      pending.current = { ...patch, ...pending.current };
      setStatus("error");
    }
  }, [note.id]);

  const queue = useCallback(
    (patch: { title?: string; bodyMd?: string }) => {
      pending.current = { ...pending.current, ...patch };
      drafts.set(note.id, { ...drafts.get(note.id), ...patch, dirty: true });
      setStatus("saving");
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, 700);
    },
    [note.id, flush],
  );

  useEffect(() => {
    const save = () => void flush();
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", save);
    return () => {
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", save);
      save();
    };
  }, [flush]);

  const openLink = useCallback(
    (title: string) => {
      startTransition(async () => {
        await flush();
        router.push(`/notes/${await openLinkAction(title)}`);
      });
    },
    [flush, router],
  );

  const trash = () => {
    startTransition(async () => {
      await trashNoteAction(note.id);
      router.push("/notes");
    });
    toast("Note moved to trash", () => {
      startTransition(async () => {
        await restoreNoteAction(note.id);
        router.push(`/notes/${note.id}`);
      });
    });
  };

  const mine = isToday
    ? tasks.filter((t) => {
        const b = planned.get(t.id);
        const plannedToday = !!b && localDay(b.start) === today;
        if (t.done) return !!t.completedAt && !!now && localDay(t.completedAt) === today;
        return plannedToday || (!!t.due && t.due <= today);
      })
    : tasks.filter((t) => t.noteId === note.id);
  const shown = [...mine.filter((t) => !t.done), ...mine.filter((t) => t.done)];
  const doneCount = mine.filter((t) => t.done).length;
  const folder = folders.find((f) => f.id === note.folderId);

  return (
    <article className="doc">
      {!isToday && (
        <Link href="/notes" className="pill back">
          <ChevronLeft size={15} strokeWidth={1.8} />
          Notes
        </Link>
      )}
      {note.daily ? (
        <h1>{note.title}</h1>
      ) : (
        <h1
          contentEditable
          suppressContentEditableWarning
          spellCheck={false}
          role="textbox"
          aria-label="Title"
          onInput={(e) => queue({ title: (e.currentTarget.textContent ?? "").replace(/\s+/g, " ").trim() })}
          onPaste={(e) => {
            e.preventDefault();
            document.execCommand("insertText", false, e.clipboardData.getData("text/plain").replace(/\s+/g, " "));
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              bodyRef.current?.querySelector<HTMLElement>(".tiptap")?.focus();
            }
          }}
        >
          {first.title}
        </h1>
      )}
      <div className="metarow">
        {note.daily ? (
          <>
            <span>Daily note</span>
            {mine.length > 0 && (
              <span>
                {doneCount} of {mine.length} tasks done
              </span>
            )}
          </>
        ) : (
          <>
            {folder && (
              <span>
                <Folder size={13} strokeWidth={1.6} />
                {folder.name}
              </span>
            )}
            {note.tags.map((t) => (
              <Link key={t} href={`/notes?tag=${encodeURIComponent(t)}`} className="tag">
                #{t}
              </Link>
            ))}
            {note.backlinks.length > 0 && (
              <span>
                {note.backlinks.length} {note.backlinks.length === 1 ? "backlink" : "backlinks"}
              </span>
            )}
          </>
        )}
        <span role="status" suppressHydrationWarning>
          {status === "saving" ? "Saving" : status === "error" ? "Not saved. Keep typing to retry." : now ? `Saved ${relTime(savedAt, now)}` : "Saved"}
        </span>
        {!note.daily && (
          <button className="ib trash" onClick={trash} aria-label="Move note to trash" title="Move to trash">
            <Trash2 size={14} strokeWidth={1.6} />
          </button>
        )}
      </div>

      {isToday && <NowCard />}

      <div ref={bodyRef}>
        <Editor
          initial={first.bodyMd}
          placeholder={isToday ? "What is on your mind today? Type [[ ]] around a title to link a note." : "Write, or paste anything. Type [[ ]] around a title to link a note."}
          onChange={(bodyMd) => queue({ bodyMd })}
          onOpenLink={openLink}
        />
      </div>

      <section aria-label="Tasks">
        <h2 className="sect">{isToday ? "Today's tasks" : "Tasks"}</h2>
        {shown.map((t) => (
          <TaskRow key={t.id} task={t} />
        ))}
        <AddTask noteId={isToday ? undefined : note.id} dueToday={isToday} />
      </section>

      {note.backlinks.length > 0 && (
        <section className="backs">
          <h3>
            <Link2 size={13} strokeWidth={1.6} />
            Linked from {note.backlinks.length} {note.backlinks.length > 1 ? "notes" : "note"}
          </h3>
          {note.backlinks.map((b) => (
            <Link key={b.id} href={`/notes/${b.id}`} className="bk">
              <b>{b.title}</b>
            </Link>
          ))}
        </section>
      )}
    </article>
  );
}

const localDay = (iso: string) => dateInTz(new Date(iso), Intl.DateTimeFormat().resolvedOptions().timeZone);

/** The day at a glance: what is happening now, what is next, and the day as a ribbon. */
function NowCard() {
  const { dayItems, nowHour, tasks, planned, today, startFocus } = useShell();
  const A = 8;
  const B = 20;
  const pc = (h: number) => Math.max(0, Math.min(100, ((h - A) / (B - A)) * 100));
  const ready = nowHour != null;
  const t = nowHour ?? 0;
  const cur = ready ? dayItems.find((x) => x.s <= t && x.e > t && !x.done) : undefined;
  const next = ready ? dayItems.find((x) => x.s > t && !x.done) : undefined;
  const open = (x: TaskLite) => !x.done;
  const focusOn =
    (cur?.taskId && tasks.find((x) => x.id === cur.taskId)) ||
    (next?.taskId && tasks.find((x) => x.id === next.taskId)) ||
    tasks.find((x) => open(x) && !!x.due && x.due <= today && !planned.has(x.id)) ||
    tasks.find(open);
  return (
    <div className="nowc">
      <div className="r1">
        <div className="st">
          <i className={cur ? "busy" : ""} />
          {!ready ? "Today" : cur ? cur.title : next ? `Free until ${fmtHour(next.s)}` : "Free for the rest of the day"}
        </div>
        <div className="nx">
          {next && (
            <>
              Next <b>{next.title}</b> in {fmtMin((next.s - t) * 60)}
            </>
          )}
        </div>
        <span className="sp" />
        {focusOn && (
          <button className="btn pri" onClick={() => startFocus(focusOn.id)}>
            Start focus <kbd>F</kbd>
          </button>
        )}
      </div>
      <div className="rib" role="img" aria-label={`Today at a glance: ${dayItems.length} scheduled`}>
        <div className="trk" />
        {dayItems
          .filter((x) => x.e > A && x.s < B)
          .map((x) => (
            <div
              key={x.key}
              className={`sg${ready && x.e <= t ? " past" : ""}`}
              title={`${x.title}, ${fmtHour(x.s)} to ${fmtHour(x.e)}`}
              style={{ left: `${pc(x.s)}%`, width: `calc(${pc(x.e) - pc(x.s)}% - 2px)`, ["--c" as string]: `var(--${x.c})` }}
            />
          ))}
        {ready && t >= A && t <= B && <div className="nw" style={{ left: `${pc(t)}%` }} />}
        {(
          [
            [8, "8 AM"],
            [12, "12 PM"],
            [16, "4 PM"],
            [20, "8 PM"],
          ] as const
        ).map(([h, l]) => (
          <span key={h} className="lb" style={{ left: `${pc(h)}%` }}>
            {l}
          </span>
        ))}
      </div>
    </div>
  );
}
