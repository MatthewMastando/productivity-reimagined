"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import {
  Calendar,
  Clock,
  FileText,
  Folder,
  GripVertical,
  Hash,
  Inbox,
  LogOut,
  Moon,
  PanelRight,
  Plus,
  Search,
  SquareCheck,
  Sun,
} from "lucide-react";
import { addDays, dateInTz, dueLabel, fmtHour, fmtMin, formatShortDate, weekStart } from "@/lib/dates";
import { attempt } from "@/lib/attempt";
import { parseCapture } from "@/services/parse-capture";
import {
  captureAction,
  createNoteAction,
  planTaskAction,
  searchNotesAction,
  toggleTaskAction,
  unplanTaskAction,
  disconnectCalendarAction,
} from "@/app/(app)/actions";
import { connectGoogleCalendar } from "@/lib/supabase/connect-google";

export type TaskLite = {
  id: string;
  title: string;
  done: boolean;
  due: string | null;
  est: number;
  noteId: string | null;
  completedAt: string | null;
};
export type BlockLite = { id: string; taskId: string; start: string; end: string };
export type EventLite = { id: string; title: string; start: string; end: string; allDay: boolean };
export type NoteLite = { id: string; title: string; folderId: string | null; isDaily: boolean; updatedAt: string };
export type ShellData = {
  email: string;
  today: string;
  inboxCount: number;
  tasks: TaskLite[];
  blocks: BlockLite[];
  events: EventLite[];
  notes: NoteLite[];
  folders: { id: string; name: string }[];
  tags: { name: string; noteIds: string[] }[];
  /** Google Calendar: off when this deployment has no Google settings. */
  calendar: "off" | "none" | "connected" | "reconnect" | "error";
};
/** One thing on a day's schedule, in local hours. */
export type DayItem = { key: string; title: string; s: number; e: number; c: string; taskId?: string; done?: boolean; col?: number; cols?: number };

type Ctx = {
  today: string;
  now: Date | null;
  tasks: TaskLite[];
  blocks: BlockLite[];
  events: EventLite[];
  notes: NoteLite[];
  folders: ShellData["folders"];
  tags: ShellData["tags"];
  calendar: ShellData["calendar"];
  planned: Map<string, BlockLite>;
  /** Today's schedule. Empty until the browser clock is known. */
  dayItems: DayItem[];
  itemsFor: (day: string) => DayItem[];
  /** Where a dragged task would land. */
  drop: { day: string; at: number; dur: number } | null;
  nowHour: number | null;
  toggleTask: (id: string) => void;
  toast: (msg: string, undo?: () => void) => void;
  startFocus: (taskId?: string) => void;
  bumpInbox: (by: number) => void;
  /** Run a server action. If it fails, say so and reload what the server has; `onFail` undoes local changes. */
  act: (fn: () => Promise<unknown>, onFail?: () => void) => void;
};
const ShellCtx = createContext<Ctx | null>(null);
export function useShell(): Ctx {
  const c = useContext(ShellCtx);
  if (!c) throw new Error("useShell must be used inside <Shell>");
  return c;
}

export const HH = 50;
export const H0 = 7;
export const H1 = 21;
const hourOf = (iso: string) => {
  const d = new Date(iso);
  return d.getHours() + d.getMinutes() / 60;
};
const NONE: DayItem[] = [];

/** Sorts a day and gives items that overlap in time their own columns. */
function sideBySide(list: DayItem[]) {
  list.sort((a, b) => a.s - b.s || b.e - a.e);
  let group: DayItem[] = [];
  let ends: number[] = [];
  const close = () => group.forEach((it) => (it.cols = ends.length));
  for (const it of list) {
    if (group.length && it.s >= Math.max(...ends)) {
      close();
      group = [];
      ends = [];
    }
    let col = ends.findIndex((e) => e <= it.s);
    if (col < 0) col = ends.length;
    ends[col] = Math.max(it.e, it.s + 0.4);
    it.col = col;
    group.push(it);
  }
  close();
}
const localYmd = (d: Date) => dateInTz(d, Intl.DateTimeFormat().resolvedOptions().timeZone);

const NAV = [
  { href: "/today", id: "today", label: "Today", icon: Sun },
  { href: "/inbox", id: "inbox", label: "Inbox", icon: Inbox },
  { href: "/notes", id: "notes", label: "Notes", icon: FileText },
  { href: "/tasks", id: "tasks", label: "Tasks", icon: SquareCheck },
  { href: "/calendar", id: "calendar", label: "Calendar", icon: Calendar },
] as const;

const isTyping = () => {
  const a = document.activeElement as HTMLElement | null;
  return !!a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.isContentEditable);
};

export function Shell({
  data,
  signOut,
  children,
}: {
  data: ShellData;
  signOut: () => Promise<void>;
  children: ReactNode;
}) {
  const router = useRouter();
  const path = usePathname();
  const [, startTransition] = useTransition();

  const [tasks, setTasks] = useState(data.tasks);
  const [blocks, setBlocks] = useState(data.blocks);
  const [inboxDelta, setInboxDelta] = useState(0);
  useEffect(() => setTasks(data.tasks), [data.tasks]);
  useEffect(() => setBlocks(data.blocks), [data.blocks]);
  useEffect(() => setInboxDelta(0), [data.inboxCount]);
  const inboxCount = Math.max(0, data.inboxCount + inboxDelta);

  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 30_000);
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!document.cookie.includes(`tz=${encodeURIComponent(tz)}`)) {
      document.cookie = `tz=${encodeURIComponent(tz)};path=/;max-age=31536000;samesite=lax`;
      router.refresh();
    }
    return () => clearInterval(t);
  }, [router]);

  const [palette, setPalette] = useState(false);
  const [rail, setRail] = useState(true);
  /** Below 1080px the schedule is a panel that slides over the page. */
  const [railOpen, setRailOpen] = useState(false);
  useEffect(() => setRailOpen(false), [path]);
  const toggleRail = useCallback(() => {
    if (matchMedia("(max-width:1080px)").matches) setRailOpen((o) => !o);
    else setRail((r) => !r);
  }, []);
  const [fresh, setFresh] = useState<string | null>(null);
  const [focus, setFocus] = useState<{ id: string; startedAt: number; extra: number } | null>(null);
  const [toastState, setToastState] = useState<{ msg: string; undo?: () => void; n: number } | null>(null);
  const [toastOn, setToastOn] = useState(false);
  const [bump, setBump] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const capRef = useRef<HTMLInputElement>(null);

  const toast = useCallback((msg: string, undo?: () => void) => {
    setToastState({ msg, undo, n: Date.now() });
    setToastOn(true);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastOn(false), 3800);
  }, []);

  const act = useCallback(
    (fn: () => Promise<unknown>, onFail?: () => void) =>
      startTransition(() =>
        attempt(fn, () => {
          onFail?.();
          toast("That did not save. Check your connection and try again.");
          router.refresh();
        }),
      ),
    [toast, router],
  );

  const today = now ? localYmd(now) : data.today;
  const nowHour = now ? now.getHours() + now.getMinutes() / 60 : null;

  const planned = useMemo(() => {
    const m = new Map<string, BlockLite>();
    for (const b of blocks) m.set(b.taskId, b);
    return m;
  }, [blocks]);

  /** Each day's schedule in local hours. Empty until the browser clock is known. */
  const byDay = useMemo(() => {
    const m = new Map<string, DayItem[]>();
    if (!now) return m;
    const add = (iso: string, it: DayItem) => {
      const day = localYmd(new Date(iso));
      m.set(day, [...(m.get(day) ?? []), it]);
    };
    const span = (s: string, e: string) => ({ s: hourOf(s), e: Math.max(localYmd(new Date(e)) === localYmd(new Date(s)) ? hourOf(e) : 24, hourOf(s) + 0.25) });
    const byId = new Map(tasks.map((t) => [t.id, t]));
    for (const e of data.events) if (!e.allDay) add(e.start, { key: e.id, title: e.title, ...span(e.start, e.end), c: "sky" });
    for (const b of blocks) {
      const t = byId.get(b.taskId);
      if (t) add(b.start, { key: b.id, title: t.title, ...span(b.start, b.end), c: "accent", taskId: t.id, done: t.done });
    }
    for (const list of m.values()) sideBySide(list);
    return m;
  }, [now, tasks, blocks, data.events]);
  const itemsFor = useCallback((day: string) => byDay.get(day) ?? NONE, [byDay]);
  const dayItems = itemsFor(today);

  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;
  const blocksRef = useRef(blocks);
  blocksRef.current = blocks;

  const toggleTask = useCallback(
    (id: string) => {
      const t = tasksRef.current.find((x) => x.id === id);
      if (!t) return;
      const done = !t.done;
      setTasks((ts) => ts.map((x) => (x.id === id ? { ...x, done, completedAt: done ? new Date().toISOString() : null } : x)));
      act(() => toggleTaskAction(id, done));
      if (done)
        toast("Task completed", () => {
          setTasks((ts) => ts.map((x) => (x.id === id ? { ...x, done: false, completedAt: null } : x)));
          act(() => toggleTaskAction(id, false));
        });
    },
    [toast, act],
  );

  const plan = useCallback(
    (id: string, hour: number, day: string) => {
      const t = tasksRef.current.find((x) => x.id === id);
      if (!t) return;
      const prev = blocksRef.current.find((b) => b.taskId === id);
      const [y, mo, d] = day.split("-").map(Number);
      const s = new Date(y, mo - 1, d, 0, Math.round(hour * 60));
      const e = new Date(s.getTime() + t.est * 60_000);
      const start = s.toISOString();
      const end = e.toISOString();
      setBlocks((bs) => [...bs.filter((b) => b.taskId !== id), { id: `tmp-${id}`, taskId: id, start, end }]);
      setFresh(id);
      act(() => planTaskAction(id, start, end));
      const when = day === localYmd(new Date()) ? "" : `${formatShortDate(day)}, `;
      toast(`${t.title} planned for ${when}${fmtHour(hour)}`, () => {
        setBlocks((bs) => [...bs.filter((b) => b.taskId !== id), ...(prev ? [prev] : [])]);
        act(() => (prev ? planTaskAction(id, prev.start, prev.end) : unplanTaskAction(id)));
      });
    },
    [toast, act],
  );

  const unplan = useCallback(
    (id: string) => {
      const prev = blocksRef.current.find((b) => b.taskId === id);
      if (!prev) return;
      setBlocks((bs) => bs.filter((b) => b.taskId !== id));
      act(() => unplanTaskAction(id));
      toast("Moved back to unscheduled", () => {
        setBlocks((bs) => [...bs, prev]);
        act(() => planTaskAction(id, prev.start, prev.end));
      });
    },
    [toast, act],
  );

  /* Drag a task onto the schedule. */
  const [drag, setDrag] = useState<{ title: string; x: number; y: number; at: number | null; day: string | null; dur: number; un: boolean } | null>(null);
  useEffect(() => {
    let d: { id: string; x: number; y: number; on: boolean; at: number | null; day: string | null; un: boolean } | null = null;
    let suppressClick = false;
    const down = (e: PointerEvent) => {
      const el = (e.target as Element).closest?.("[data-drag]") as HTMLElement | null;
      if (!el || e.button) return;
      d = { id: el.dataset.drag!, x: e.clientX, y: e.clientY, on: false, at: null, day: null, un: false };
    };
    const move = (e: PointerEvent) => {
      if (!d) return;
      const t = tasksRef.current.find((x) => x.id === d!.id);
      if (!t) return void (d = null);
      if (!d.on) {
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
        d.on = true;
        document.body.classList.add("dragging");
      }
      const dur = t.est / 60;
      let at: number | null = null;
      let day: string | null = null;
      for (const g of document.querySelectorAll<HTMLElement>("[data-day]")) {
        const r = g.getBoundingClientRect();
        const sr = (g.closest(".gscroll,.view") ?? g).getBoundingClientRect();
        if (r.width && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= sr.top && e.clientY <= sr.bottom) {
          const h = H0 + (e.clientY - r.top) / HH - dur / 2;
          at = Math.max(H0, Math.min(H1 - dur, Math.round(h * 4) / 4));
          day = g.dataset.day!;
          break;
        }
      }
      const u = document.getElementById("uns")?.getBoundingClientRect();
      const un = !!u && !!u.width && e.clientX >= u.left && e.clientX <= u.right && e.clientY >= u.top && e.clientY <= u.bottom;
      d.at = at;
      d.day = day;
      d.un = un;
      setDrag({ title: t.title, x: e.clientX, y: e.clientY, at, day, dur, un });
    };
    const up = () => {
      const cur = d;
      d = null;
      if (!cur?.on) return;
      suppressClick = true;
      setTimeout(() => (suppressClick = false), 50);
      document.body.classList.remove("dragging");
      setDrag(null);
      if (cur.at != null && cur.day) plan(cur.id, cur.at, cur.day);
      else if (cur.un) unplan(cur.id);
    };
    const click = (e: MouseEvent) => {
      if (suppressClick) {
        e.stopPropagation();
        e.preventDefault();
      }
    };
    document.addEventListener("pointerdown", down);
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", up);
    document.addEventListener("click", click, true);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", up);
      document.removeEventListener("click", click, true);
    };
  }, [plan, unplan]);

  /* Focus mode */
  const startFocus = useCallback(
    (taskId?: string) => {
      const ts = tasksRef.current;
      const hourNow = new Date().getHours() + new Date().getMinutes() / 60;
      const next = [...blocksRef.current]
        .filter((b) => localYmd(new Date(b.start)) === localYmd(new Date()) && hourOf(b.end) > hourNow)
        .sort((a, b) => a.start.localeCompare(b.start))
        .map((b) => ts.find((t) => t.id === b.taskId && !t.done))
        .find(Boolean);
      const t = (taskId && ts.find((x) => x.id === taskId)) || next || ts.find((x) => !x.done && x.due === localYmd(new Date())) || ts.find((x) => !x.done);
      if (!t) return toast("Nothing open to focus on");
      setFocus({ id: t.id, startedAt: Date.now(), extra: 0 });
      if (t.noteId) router.push(`/notes/${t.noteId}`);
    },
    [router, toast],
  );
  const endFocus = useCallback(
    (done: boolean) => {
      setFocus((f) => {
        if (f && done) queueMicrotask(() => toggleTask(f.id));
        return null;
      });
    },
    [toggleTask],
  );

  const toggleTheme = useCallback(() => {
    const r = document.documentElement;
    const next = getComputedStyle(r).colorScheme.includes("dark") ? "light" : "dark";
    r.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
  }, []);

  const newNote = useCallback(() => {
    act(async () => router.push(`/notes/${await createNoteAction()}`));
  }, [router, act]);

  /* Keyboard */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
        return;
      }
      if (e.key === "Escape") {
        if (palette) return setPalette(false);
        if (railOpen) return setRailOpen(false);
        if (isTyping()) return (document.activeElement as HTMLElement).blur();
        if (focus) return endFocus(false);
        return;
      }
      if (palette || e.metaKey || e.ctrlKey || e.altKey || isTyping()) return;
      const k = e.key.toLowerCase();
      if (k === "c" || k === "/") {
        e.preventDefault();
        capRef.current?.focus();
      } else if (k === "f") {
        if (focus) endFocus(false);
        else startFocus();
      } else if (k === "d" && focus) endFocus(true);
      else if (k === "]") toggleRail();
      else if (k >= "1" && k <= "5") router.push(NAV[+k - 1].href);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [palette, focus, railOpen, toggleRail, endFocus, startFocus, router]);

  const onCapture = useCallback(
    (raw: string, direct: boolean) => {
      const p = parseCapture(raw);
      if (!p.text) return;
      const asTask = direct && p.kind === "task";
      act(() => captureAction(raw, asTask), () => !asTask && setInboxDelta((n) => n - 1));
      if (asTask) {
        toast(`Task added${p.date ? `, due ${dueLabel(p.date, today)}` : ""}`);
        setBump("tasks");
      } else {
        setInboxDelta((n) => n + 1);
        toast("Captured to Inbox");
        flyToInbox(p.text, capRef.current, () => setBump("inbox"));
      }
      setTimeout(() => setBump(null), 700);
    },
    [toast, today, act],
  );

  const bumpInbox = useCallback((by: number) => setInboxDelta((n) => n + by), []);
  const dDay = drag?.day ?? null;
  const dAt = drag?.at ?? null;
  const dDur = drag?.dur ?? 0;
  const drop = useMemo(() => (dDay && dAt != null ? { day: dDay, at: dAt, dur: dDur } : null), [dDay, dAt, dDur]);

  const ctx = useMemo<Ctx>(
    () => ({ today, now, tasks, blocks, events: data.events, notes: data.notes, folders: data.folders, tags: data.tags, calendar: data.calendar, planned, dayItems, itemsFor, drop, nowHour, toggleTask, toast, startFocus, bumpInbox, act }),
    [today, now, tasks, blocks, data.events, data.notes, data.folders, data.tags, data.calendar, planned, dayItems, itemsFor, drop, nowHour, toggleTask, toast, startFocus, bumpInbox, act],
  );
  const noteCount = data.notes.filter((n) => !n.isDaily).length;
  const recent = useMemo(() => data.notes.slice(0, 40).map((n) => ({ id: n.id, title: n.title })), [data.notes]);

  const openTasks = tasks.filter((t) => !t.done).length;
  const section = NAV.find((n) => path.startsWith(n.href))?.id ?? "today";
  const counts: Record<string, number> = { inbox: inboxCount, tasks: openTasks };
  const focusTask = focus ? tasks.find((t) => t.id === focus.id) : null;

  const navItems = NAV.map(({ href, id, label, icon: Icon }) => (
    <Link key={id} href={href} data-nav={id} className={`nv${section === id ? " on" : ""}`} aria-current={section === id ? "page" : undefined}>
      <Icon className="i" size={16} strokeWidth={1.6} />
      {label}
      {counts[id] ? <em className={bump === id ? "bump" : ""}>{counts[id]}</em> : null}
    </Link>
  ));

  const crumb: Record<string, [string, string]> = {
    today: ["Today", formatShortDate(today)],
    inbox: ["Inbox", inboxCount ? `${inboxCount} to sort` : "All sorted"],
    notes: ["Notes", `${noteCount} ${noteCount === 1 ? "note" : "notes"}`],
    tasks: ["Tasks", `${openTasks} open`],
    calendar: ["Calendar", `${formatShortDate(weekStart(today))} to ${formatShortDate(addDays(weekStart(today), 6))}`],
  };

  return (
    <ShellCtx.Provider value={ctx}>
      <div className={`app${focusTask ? " focus" : ""}${rail ? "" : " norail"}${railOpen ? " railopen" : ""}`}>
        <nav className="side" aria-label="Main">
          <div className="ws">
            <i />
            Productivity
          </div>
          <button className="find" onClick={() => setPalette(true)}>
            <Search className="i" size={15} strokeWidth={1.6} />
            Search
            <span className="sp" />
            <kbd>⌘K</kbd>
          </button>
          {navItems}
          {data.folders.length > 0 && <div className="sh">Folders</div>}
          {data.folders.map((f) => (
            <Link key={f.id} href={`/notes?folder=${f.id}`} className="nv">
              <Folder className="i" size={16} strokeWidth={1.6} />
              {f.name}
              <em>{data.notes.filter((n) => n.folderId === f.id).length || ""}</em>
            </Link>
          ))}
          {data.tags.length > 0 && <div className="sh">Tags</div>}
          {data.tags.slice(0, 8).map((t) => (
            <Link key={t.name} href={`/notes?tag=${encodeURIComponent(t.name)}`} className="nv">
              <Hash className="i" size={16} strokeWidth={1.6} />
              {t.name}
              <em>{t.noteIds.length}</em>
            </Link>
          ))}
          <div className="foot">
            <div className="who" title={data.email}>
              <span>{data.email}</span>
            </div>
            <span className="sp" />
            <button className="ib" onClick={toggleTheme} aria-label="Switch theme" title="Switch theme">
              <Moon size={15} strokeWidth={1.6} />
            </button>
            <form action={signOut}>
              <button className="ib" aria-label="Sign out" title="Sign out">
                <LogOut size={15} strokeWidth={1.6} />
              </button>
            </form>
          </div>
        </nav>

        <div className="shell">
          <main className="main">
            {focusTask && focus ? (
              <FocusBar task={focusTask} focus={focus} onPlus={() => setFocus((f) => f && { ...f, extra: f.extra + 15 })} onDone={() => endFocus(true)} onExit={() => endFocus(false)} />
            ) : (
              <header className="bar">
                <div className="crumb">
                  {crumb[section][0]} <span>{crumb[section][1]}</span>
                </div>
                <span className="sp" />
                {section === "notes" && (
                  <button className="pill" onClick={newNote}>
                    <Plus size={14} strokeWidth={1.8} />
                    New note
                  </button>
                )}
                <button className="pill" onClick={() => setPalette(true)} aria-label="Search and commands">
                  <Search size={14} strokeWidth={1.6} />
                  <kbd>⌘K</kbd>
                </button>
                <button className="ib railbtn" onClick={toggleRail} aria-label="Toggle schedule panel" title="Toggle side panel  ]">
                  <PanelRight size={16} strokeWidth={1.6} />
                </button>
              </header>
            )}
            <div className="view enter" key={section}>
              {children}
            </div>
            <div className={`toast${toastOn ? " show" : ""}`} role="status">
              <span>{toastState?.msg}</span>
              {toastState?.undo && (
                <button
                  onClick={() => {
                    toastState.undo?.();
                    setToastOn(false);
                  }}
                >
                  Undo
                </button>
              )}
            </div>
            <Island inputRef={capRef} onCapture={onCapture} today={today} />
          </main>
          <Rail fresh={fresh} unsOver={!!drag?.un} listOnly={section === "calendar"} />
        </div>
        <nav className="tabs" aria-label="Main">
          {navItems}
        </nav>
      </div>
      {drag && (
        <div className={`ghost${drag.x > window.innerWidth - 370 ? " flip" : ""}`} style={{ left: drag.x, top: drag.y }}>
          <b>{drag.title}</b>
          {drag.at != null && (
            <span className="dim">
              {fmtHour(drag.at)} to {fmtHour(drag.at + drag.dur)}
            </span>
          )}
        </div>
      )}
      {palette && (
        <Palette
          onClose={() => setPalette(false)}
          recent={recent}
          tasks={tasks}
          commands={[
            { label: "New note", run: newNote },
            { label: "Start focus", run: () => startFocus() },
            { label: "Switch theme", run: toggleTheme },
            ...(data.calendar === "none" || data.calendar === "reconnect"
              ? [{ label: "Connect Google Calendar", run: () => void connectGoogleCalendar() }]
              : data.calendar === "off"
                ? []
                : [{ label: "Disconnect Google Calendar", run: () => act(async () => { await disconnectCalendarAction(); toast("Google Calendar disconnected"); }) }]),
            { label: "Sign out", run: () => startTransition(() => signOut()) },
          ]}
          onCapture={(q) => onCapture(q, false)}
        />
      )}
    </ShellCtx.Provider>
  );
}

function flyToInbox(text: string, from: HTMLElement | null, done: () => void) {
  const to = [...document.querySelectorAll<HTMLElement>('[data-nav="inbox"]')].find((e) => e.offsetParent);
  if (!from || !to || !document.body.animate || matchMedia("(prefers-reduced-motion:reduce)").matches) return done();
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const el = document.createElement("div");
  el.className = "fly";
  el.textContent = text;
  el.style.left = `${a.left}px`;
  el.style.top = `${a.top + 6}px`;
  document.body.append(el);
  el.animate(
    [
      { transform: "translate(0,0) scale(1)", opacity: 1 },
      { transform: `translate(${b.left + 14 - a.left}px,${b.top + 2 - a.top}px) scale(.25)`, opacity: 0.3 },
    ],
    { duration: 560, easing: "cubic-bezier(.55,0,.15,1)" },
  ).onfinish = () => {
    el.remove();
    done();
  };
}

function FocusBar({
  task,
  focus,
  onPlus,
  onDone,
  onExit,
}: {
  task: TaskLite;
  focus: { startedAt: number; extra: number };
  onPlus: () => void;
  onDone: () => void;
  onExit: () => void;
}) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const total = (task.est + focus.extra) * 60;
  const elapsed = Math.min(total, (Date.now() - focus.startedAt) / 1000);
  const left = Math.max(0, total - elapsed);
  return (
    <header className="bar" style={{ ["--p" as string]: `${((elapsed / total) * 100).toFixed(2)}%` }}>
      <i className="fdot" />
      <div className="crumb">
        Focus <span>{task.title}</span>
      </div>
      <span className="sp" />
      <span className="ftime" suppressHydrationWarning>
        {Math.floor(left / 60)}:{String(Math.floor(left % 60)).padStart(2, "0")} left
      </span>
      <button className="pill" onClick={onPlus}>
        +15m
      </button>
      <button className="btn pri" onClick={onDone}>
        Done <kbd>D</kbd>
      </button>
      <button className="pill" onClick={onExit}>
        Exit <kbd>esc</kbd>
      </button>
    </header>
  );
}

function Island({
  inputRef,
  onCapture,
  today,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>;
  onCapture: (raw: string, direct: boolean) => void;
  today: string;
}) {
  const [v, setV] = useState("");
  const [focused, setFocused] = useState(false);
  const p = parseCapture(v);
  return (
    <form className="island" autoComplete="off" onSubmit={(e) => e.preventDefault()}>
      <div className="irow">
        <Plus className="i" size={17} strokeWidth={1.8} />
        <input
          ref={inputRef}
          id="capture"
          value={v}
          placeholder="Capture a thought"
          aria-label="Capture a thought"
          onChange={(e) => setV(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onCapture(v, e.shiftKey);
              setV("");
            }
          }}
        />
        <kbd>{focused ? "↵" : "C"}</kbd>
      </div>
      <div className="ihint">
        <div>
          <div className="in">
            {v.trim() ? (
              <>
                <span className={`chip${p.kind === "task" ? " plan" : ""}`}>
                  {p.kind === "task" ? <SquareCheck size={12} /> : <FileText size={12} />}
                  {p.kind === "task" ? "Task" : "Note"}
                </span>
                {p.date && (
                  <span className={`chip${p.date === today ? " due" : ""}`}>
                    <Calendar size={12} />
                    {dueLabel(p.date, today)}
                  </span>
                )}
                {p.tags.map((t) => (
                  <span key={t} className="chip">
                    #{t}
                  </span>
                ))}
                <span className="keys">
                  <span>
                    <kbd>↵</kbd> Inbox
                  </span>
                  {p.kind === "task" && (
                    <span>
                      <kbd>⇧↵</kbd> Add now
                    </span>
                  )}
                </span>
              </>
            ) : (
              <>
                <span>
                  Start with <kbd>[]</kbd> for a task. Add <kbd>#tag</kbd> or <kbd>@fri</kbd>.
                </span>
                <span className="keys">
                  <span>
                    <kbd>esc</kbd> Close
                  </span>
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}

export function HourLines() {
  return (
    <>
      {Array.from({ length: H1 - H0 + 1 }, (_, i) => (
        <div key={i} className="hr" style={{ top: i * HH }}>
          <span>
            {(H0 + i) % 12 || 12} {H0 + i < 12 ? "AM" : "PM"}
          </span>
        </div>
      ))}
    </>
  );
}

export function Block({ item, fresh, past }: { item: DayItem; fresh?: boolean; past?: boolean }) {
  const s = Math.max(H0, item.s);
  const e = Math.min(H1, item.e);
  if (e <= s) return null;
  return (
    <div
      className={`blk${item.taskId ? " task" : ""}${item.done ? " isdone" : ""}${fresh ? " fresh" : ""}${e - s < 0.5 ? " sm" : ""}${past && !item.done ? " past" : ""}${(item.cols ?? 1) > 1 ? " split" : ""}`}
      data-drag={item.taskId}
      title={`${item.title}, ${fmtHour(item.s)} to ${fmtHour(item.e)}`}
      style={{ top: (s - H0) * HH + 1, height: Math.max(20, (e - s) * HH - 2), ["--c" as string]: `var(--${item.c})`, ["--col" as string]: item.col ?? 0, ["--cols" as string]: item.cols ?? 1 }}
    >
      <b>{item.title}</b>
      <span>
        {fmtHour(item.s)} to {fmtHour(item.e)}
      </span>
    </div>
  );
}

/** Where a dragged task will land in a day column. */
export function DropSlot({ day }: { day: string }) {
  const { drop } = useShell();
  if (!drop || drop.day !== day) return null;
  return (
    <div className="drop" style={{ top: (drop.at - H0) * HH + 1, height: Math.max(20, drop.dur * HH - 2) }} />
  );
}

/** Today's schedule with the unscheduled tasks under it. On the calendar, just the tasks. */
function Rail({ fresh, unsOver, listOnly }: { fresh: string | null; unsOver: boolean; listOnly: boolean }) {
  const { tasks, planned, dayItems, nowHour, today, calendar } = useShell();
  const scroller = useRef<HTMLDivElement>(null);
  const didScroll = useRef(false);
  useEffect(() => {
    if (nowHour == null || didScroll.current || !scroller.current) return;
    didScroll.current = true;
    scroller.current.scrollTop = Math.max(0, (nowHour - H0 - 3) * HH);
  }, [nowHour]);
  const all = tasks.filter((t) => !t.done && !planned.has(t.id));
  const unscheduled = listOnly ? all : all.slice(0, 7);
  return (
    <aside className={`rail${listOnly ? " list" : ""}`} aria-label={listOnly ? "Unscheduled tasks" : "Today's schedule"}>
      <div className="bar" style={{ paddingLeft: 16 }}>
        <div className="crumb">{listOnly ? "Unscheduled" : <>{formatShortDate(today)} <span>Today</span></>}</div>
        {(calendar === "none" || calendar === "reconnect") && (
          <button className="btn gcal" onClick={() => void connectGoogleCalendar()} title="Show your Google Calendar here and add planned tasks to it">
            <Calendar size={13} />
            {calendar === "none" ? "Connect calendar" : "Reconnect calendar"}
          </button>
        )}
        {calendar === "error" && <span className="gcal dim">Calendar is not responding</span>}
      </div>
      <div className="gscroll" ref={scroller} hidden={listOnly}>
        <div className="hgrid" data-day={today} style={{ height: (H1 - H0) * HH }}>
          <HourLines />
          {dayItems.map((it) => (
            <Block key={it.key} item={it} fresh={fresh === it.taskId} past={nowHour != null && it.e <= nowHour} />
          ))}
          {nowHour != null && nowHour >= H0 && nowHour <= H1 && (
            <div className="nowl" style={{ top: (nowHour - H0) * HH }}>
              <span>{fmtHour(nowHour)}</span>
            </div>
          )}
          <DropSlot day={today} />
        </div>
      </div>
      <div className={`uns${unsOver ? " over" : ""}`} id="uns">
        {!listOnly && (
          <h3>
            Unscheduled<span>{all.length || ""}</span>
          </h3>
        )}
        {unscheduled.length ? (
          unscheduled.map((t) => (
            <div key={t.id} className="ut" data-drag={t.id}>
              <GripVertical className="i" size={14} />
              <span>{t.title}</span>
              <em className="dim" style={{ fontStyle: "normal", fontSize: 12 }}>
                {fmtMin(t.est)}
              </em>
            </div>
          ))
        ) : (
          <div className="dim" style={{ padding: 4 }}>
            {tasks.some((t) => !t.done) ? "Everything open has a time." : "Open tasks appear here. Drag one onto a time."}
          </div>
        )}
      </div>
    </aside>
  );
}

/** A task line: checkbox, title, estimate, due or planned time, and a grip to drag it onto the schedule. */
export function TaskRow({ task }: { task: TaskLite }) {
  const { toggleTask, planned, today, now } = useShell();
  const b = planned.get(task.id);
  const start = b ? new Date(b.start) : null;
  const day = start ? localYmd(start) : null;
  const over = !!b && !!now && new Date(b.end) <= now;
  return (
    <div className={`tl${task.done ? " done" : ""}`}>
      <button className="cb" onClick={() => toggleTask(task.id)} aria-label={`${task.done ? "Reopen" : "Complete"} ${task.title}`}>
        <svg viewBox="0 0 16 16">
          <path d="M4 8.4l2.6 2.6L12 5.6" />
        </svg>
      </button>
      <span className="tt">{task.title}</span>
      <span className="sp" />
      <span className="dim" style={{ fontSize: 12, flex: "none" }}>
        {fmtMin(task.est)}
      </span>
      {start && day ? (
        <span className={`chip ${over || task.done ? "was" : "plan"}`} suppressHydrationWarning>
          <Clock size={12} />
          {day === today ? "" : `${dueLabel(day, today) === "Overdue" ? formatShortDate(day) : dueLabel(day, today)} `}
          {fmtHour(start.getHours() + start.getMinutes() / 60)}
        </span>
      ) : task.due && !task.done ? (
        <span className={`chip${task.due < today ? " over" : task.due === today ? " due" : ""}`}>{dueLabel(task.due, today)}</span>
      ) : null}
      {task.done ? (
        <span className="grip" style={{ visibility: "hidden" }} />
      ) : (
        <span className="grip" data-drag={task.id} title="Drag onto the schedule">
          <GripVertical size={14} />
        </span>
      )}
    </div>
  );
}

type PalItem = { group: string; label: string; hint?: string; icon: ReactNode; run: () => void };
function Palette({
  onClose,
  recent,
  tasks,
  commands,
  onCapture,
}: {
  onClose: () => void;
  recent: { id: string; title: string }[];
  tasks: TaskLite[];
  commands: { label: string; run: () => void }[];
  onCapture: (q: string) => void;
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const [found, setFound] = useState<{ id: string; title: string }[] | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = q.trim();
    if (!query) return setFound(null);
    let live = true;
    const t = setTimeout(async () => {
      try {
        const r = await searchNotesAction(query);
        if (live) setFound(r);
      } catch {}
    }, 140);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q]);

  const items = useMemo<PalItem[]>(() => {
    const query = q.trim().toLowerCase();
    const m = (s: string) => !query || query.split(/\s+/).every((w) => s.toLowerCase().includes(w));
    const out: PalItem[] = [];
    NAV.forEach((n, idx) => {
      if (m(`go to ${n.label}`)) out.push({ group: "Go to", label: n.label, hint: String(idx + 1), icon: <n.icon size={16} strokeWidth={1.6} />, run: () => router.push(n.href) });
    });
    const notes = query ? (found ?? recent.filter((n) => m(n.title))) : recent.slice(0, 5);
    for (const n of notes) out.push({ group: "Notes", label: n.title || "Untitled", icon: <FileText size={16} strokeWidth={1.6} />, run: () => router.push(`/notes/${n.id}`) });
    for (const t of tasks.filter((t) => !t.done && m(t.title)).slice(0, 5))
      out.push({ group: "Tasks", label: t.title, icon: <SquareCheck size={16} strokeWidth={1.6} />, run: () => router.push(t.noteId ? `/notes/${t.noteId}` : "/tasks") });
    for (const c of commands) if (m(c.label)) out.push({ group: "Commands", label: c.label, icon: <Plus size={16} strokeWidth={1.6} />, run: c.run });
    if (query) out.push({ group: "Capture", label: `Capture “${q.trim()}” to Inbox`, icon: <Inbox size={16} strokeWidth={1.6} />, run: () => onCapture(q) });
    return out;
  }, [q, found, recent, tasks, commands, router, onCapture]);

  const sel = Math.min(i, items.length - 1);
  useEffect(() => {
    listRef.current?.querySelector(".on")?.scrollIntoView({ block: "nearest" });
  }, [sel]);
  const run = (idx: number) => {
    const it = items[idx];
    onClose();
    it?.run();
  };
  let group = "";
  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pal" role="dialog" aria-label="Search and commands">
        <input
          autoFocus
          value={q}
          placeholder="Search notes, tasks and commands"
          aria-label="Search"
          onChange={(e) => {
            setQ(e.target.value);
            setI(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setI((sel + 1) % items.length);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setI((sel - 1 + items.length) % items.length);
            } else if (e.key === "Enter") {
              e.preventDefault();
              run(sel);
            }
          }}
        />
        <div className="plist" ref={listRef}>
          {items.map((it, idx) => {
            const head = it.group !== group ? <h4>{(group = it.group)}</h4> : null;
            return (
              <div key={`${it.group}-${idx}`}>
                {head}
                <button className={`pi${idx === sel ? " on" : ""}`} onMouseMove={() => setI(idx)} onClick={() => run(idx)}>
                  <span className="i" style={{ display: "flex" }}>
                    {it.icon}
                  </span>
                  <span>{it.label}</span>
                  <em>{it.hint}</em>
                </button>
              </div>
            );
          })}
        </div>
        <div className="pfoot">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> Move
          </span>
          <span>
            <kbd>↵</kbd> Open
          </span>
          <span className="sp" />
          <span>
            <kbd>esc</kbd> Close
          </span>
        </div>
      </div>
    </div>
  );
}
