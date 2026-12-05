"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { fileInboxAction } from "@/app/(app)/actions";
import { dueLabel, parts, relTime } from "@/lib/dates";
import { parseCapture } from "@/services/parse-capture";
import { useShell } from "./shell";

/** `day` is the day it was captured, in the user's time zone, so "@today" reads the same everywhere. */
type Item = { id: string; raw: string; at: string; day: string };
const parse = (it: Item) => parseCapture(it.raw, parts(it.day));
type Kind = "note" | "task" | "discard";

/** Highlights the capture syntax inside the raw text. */
function Marks({ raw }: { raw: string }) {
  const out: React.ReactNode[] = [];
  let last = 0;
  for (const m of raw.matchAll(/^\[\s?\]|(?<=^|\s)#[\p{L}\p{N}_\-/]+|(?<=^|\s)@[\w-]+/gu)) {
    const i = m.index ?? 0;
    if (i > last) out.push(raw.slice(last, i));
    const c = m[0].startsWith("#") ? "t" : m[0].startsWith("@") ? "d" : "k";
    out.push(
      <span key={i} className={`tk ${c}`}>
        {m[0]}
      </span>,
    );
    last = i + m[0].length;
  }
  if (last < raw.length) out.push(raw.slice(last));
  return <>{out}</>;
}

export function InboxList({ items }: { items: Item[] }) {
  const { today, now, toast, bumpInbox, act } = useShell();
  const [leaving, setLeaving] = useState<ReadonlySet<string>>(new Set());
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  const [sel, setSel] = useState(0);
  const list = items.filter((i) => !gone.has(i.id));
  const live = list.filter((i) => !leaving.has(i.id));
  const cur = Math.min(sel, Math.max(0, live.length - 1));
  const root = useRef<HTMLDivElement>(null);

  const file = useCallback(
    (item: Item, as?: Kind) => {
      const kind = as ?? parse(item).kind;
      setLeaving((s) => new Set(s).add(item.id));
      setTimeout(() => setGone((s) => new Set(s).add(item.id)), 280);
      bumpInbox(-1);
      const without = (set: ReadonlySet<string>) => new Set([...set].filter((id) => id !== item.id));
      act(
        () => fileInboxAction(item.id, kind),
        () => {
          setLeaving(without);
          setGone(without);
          bumpInbox(1);
        },
      );
      toast(kind === "discard" ? "Discarded" : kind === "task" ? "Filed as a task" : "Filed as a note");
    },
    [bumpInbox, toast, act],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const a = document.activeElement as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.isContentEditable)) return;
      if (document.querySelector(".scrim, .app.focus")) return;
      const item = live[cur];
      const k = e.key.toLowerCase();
      if (k === "j" || k === "arrowdown") setSel(Math.min(cur + 1, live.length - 1));
      else if (k === "k" || k === "arrowup") setSel(Math.max(cur - 1, 0));
      else if (!item) return;
      else if (k === "n") file(item, "note");
      else if (k === "t") file(item, "task");
      else if (k === "d" || k === "backspace") file(item, "discard");
      else if (k === "enter") file(item);
      else return;
      e.preventDefault();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [live, cur, file]);

  useEffect(() => {
    root.current?.querySelector(".sel")?.scrollIntoView({ block: "nearest" });
  }, [cur]);

  return (
    <div className="page" ref={root}>
      <h1>Inbox</h1>
      <p>Everything you capture lands here. Sort each one with a single key.</p>
      {list.length ? (
        list.map((it) => {
          const p = parse(it);
          const on = live[cur]?.id === it.id;
          return (
            <div key={it.id} className={`row inb${on ? " sel" : ""}${leaving.has(it.id) ? " out" : ""}`} onMouseMove={() => !on && setSel(Math.max(0, live.indexOf(it)))} onClick={() => !on && setSel(Math.max(0, live.indexOf(it)))}>
              <div className="top">
                <div className="raw">
                  <Marks raw={it.raw} />
                </div>
                <span className="dim" style={{ fontSize: 12 }} suppressHydrationWarning>
                  {now ? relTime(it.at, now) : ""}
                </span>
                <div className="acts">
                  <button className={`btn${p.kind === "note" ? " pri" : ""}`} onClick={() => file(it, "note")}>
                    Note <kbd>N</kbd>
                  </button>
                  <button className={`btn${p.kind === "task" ? " pri" : ""}`} onClick={() => file(it, "task")}>
                    Task <kbd>T</kbd>
                  </button>
                  <button className="btn" onClick={() => file(it, "discard")}>
                    Discard <kbd>D</kbd>
                  </button>
                </div>
              </div>
              <div className="sug">
                Looks like a {p.kind}
                {p.date && <span className={`chip${p.date < today ? " over" : p.date === today ? " due" : ""}`}>{dueLabel(p.date, today)}</span>}
                {p.tags.map((t) => (
                  <span key={t} className="tag">
                    #{t}
                  </span>
                ))}
              </div>
            </div>
          );
        })
      ) : (
        <div className="empty">
          <b>Inbox zero</b>Press C anywhere to capture the next thought.
        </div>
      )}
      {live.length > 0 && (
        <div className="keysrow">
          <span>
            <kbd>J</kbd> <kbd>K</kbd> Move
          </span>
          <span>
            <kbd>↵</kbd> File as suggested
          </span>
        </div>
      )}
    </div>
  );
}
