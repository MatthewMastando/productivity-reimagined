import { Circle } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/page-header";
import { getServices } from "@/lib/services";

export default async function TasksPage() {
  const { services } = await getServices();
  const tasks = await services.tasks.list({ status: "open" });
  return (
    <>
      <PageHeader title="Tasks" />
      {tasks.length === 0 ? (
        <EmptyState title="Nothing to do" hint="Start a capture with [] to make a task." />
      ) : (
        <ul className="px-3 py-2">
          {tasks.map((t) => (
            <li key={t.id} className="flex h-9 items-center gap-3 rounded-md px-2 hover:bg-hover">
              <Circle className="size-3.5 shrink-0 text-faint" />
              <span className="truncate text-[13px]">{t.title}</span>
              {t.due_date && <span className="ml-auto text-[12px] text-faint">{t.due_date}</span>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
