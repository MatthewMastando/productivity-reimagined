import { EmptyState, PageHeader } from "@/components/page-header";

export default function CalendarPage() {
  return (
    <>
      <PageHeader title="Calendar" />
      <EmptyState title="Google Calendar connects in weeks 4 to 5" hint="Week and day views, with tasks you can drag onto your schedule." />
    </>
  );
}
