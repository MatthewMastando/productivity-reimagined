import { EmptyState, PageHeader } from "@/components/page-header";
import { getServices } from "@/lib/services";

export default async function NotesPage() {
  const { services } = await getServices();
  const notes = await services.notes.list();
  return (
    <>
      <PageHeader title="Notes" />
      {notes.length === 0 ? (
        <EmptyState title="No notes yet" hint="Capture something in the Inbox and turn it into a note. The editor arrives next." />
      ) : (
        <ul className="px-3 py-2">
          {notes.map((n) => (
            <li key={n.id} className="flex h-9 items-center justify-between rounded-md px-2 hover:bg-hover">
              <span className="truncate text-[13px]">{n.title || "Untitled"}</span>
              <span className="text-[12px] text-faint">{new Date(n.updated_at).toLocaleDateString()}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
