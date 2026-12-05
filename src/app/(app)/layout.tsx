import { redirect } from "next/navigation";
import { Shell, type ShellData } from "@/components/shell";
import { formatShortDate } from "@/lib/dates";
import { getServices } from "@/lib/services";
import { createClient } from "@/lib/supabase/server";
import { getToday } from "@/lib/tz";

async function signOut() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

const DAY = 86_400_000;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { services, user } = await getServices();
  const today = await getToday();
  const range = { start: new Date(Date.now() - 8 * DAY).toISOString(), end: new Date(Date.now() + 9 * DAY).toISOString() };
  const [inbox, tasks, cal, folders, tags, notes] = await Promise.all([
    services.capture.listInbox(),
    services.tasks.list(),
    services.calendar.load(range),
    services.notes.folders.list(),
    services.notes.listTags(),
    services.notes.list({ limit: 300 }),
  ]);

  const data: ShellData = {
    email: user.email ?? "",
    today,
    inboxCount: inbox.length,
    tasks: tasks.map((t) => ({
      id: t.id,
      title: t.title,
      done: t.status === "done",
      due: t.due_date,
      est: t.estimate_min ?? 30,
      noteId: t.note_id,
      completedAt: t.completed_at,
    })),
    blocks: cal.blocks.map((b) => ({ id: b.id, taskId: b.task_id, start: b.start_at, end: b.end_at })),
    events: cal.events.map((e) => ({ id: e.id, title: e.title, start: e.start, end: e.end, allDay: e.allDay })),
    calendar: services.sources.googleAvailable ? cal.state : "off",
    notes: notes.map((n) => ({
      id: n.id,
      title: n.is_daily && n.daily_date ? formatShortDate(n.daily_date) : n.title,
      folderId: n.folder_id,
      isDaily: n.is_daily,
      updatedAt: n.updated_at,
    })),
    folders: folders.map((f) => ({ id: f.id, name: f.name })),
    tags,
  };

  return (
    <Shell data={data} signOut={signOut}>
      {children}
    </Shell>
  );
}
