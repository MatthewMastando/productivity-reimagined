import { CheckSquare, FileText, X } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/page-header";
import { getServices } from "@/lib/services";
import { parseCapture } from "@/services";
import { CaptureBox } from "./capture-box";
import { discardAction, processAction } from "./actions";

export default async function InboxPage() {
  const { services } = await getServices();
  const items = await services.capture.listInbox();

  return (
    <>
      <PageHeader title="Inbox">
        <span className="text-[12px] text-faint">{items.length || ""}</span>
      </PageHeader>
      <CaptureBox />
      {items.length === 0 ? (
        <EmptyState title="Inbox zero" hint="Anything you capture lands here until you turn it into a note or task." />
      ) : (
        <ul className="mt-3 px-3">
          {items.map((item) => {
            const p = parseCapture(item.raw_text, new Date(item.captured_at));
            return (
              <li key={item.id} className="group flex h-9 items-center gap-3 rounded-md px-2 hover:bg-hover">
                {p.kind === "task" ? (
                  <CheckSquare className="size-3.5 shrink-0 text-faint" />
                ) : (
                  <FileText className="size-3.5 shrink-0 text-faint" />
                )}
                <span className="truncate text-[13px]">{p.text}</span>
                {p.tags.map((t) => (
                  <span key={t} className="shrink-0 rounded px-1.5 py-0.5 text-[11px] text-muted ring-1 ring-border">
                    #{t}
                  </span>
                ))}
                {p.date && <span className="shrink-0 text-[12px] text-faint">{p.date}</span>}
                <div className="ml-auto flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <ActionButton label="Note" action={processAction.bind(null, item.id, "note")} />
                  <ActionButton label="Task" action={processAction.bind(null, item.id, "task")} />
                  <form action={discardAction.bind(null, item.id)}>
                    <button title="Discard" className="rounded p-1 text-faint hover:bg-border hover:text-fg">
                      <X className="size-3.5" />
                    </button>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function ActionButton({ label, action }: { label: string; action: () => Promise<void> }) {
  return (
    <form action={action}>
      <button className="h-6 rounded px-2 text-[12px] text-muted ring-1 ring-border hover:bg-elevated hover:text-fg">
        → {label}
      </button>
    </form>
  );
}
