import { InboxList } from "@/components/inbox-list";
import { dateInTz } from "@/lib/dates";
import { getServices } from "@/lib/services";
import { getTz } from "@/lib/tz";

export default async function InboxPage() {
  const { services } = await getServices();
  const [items, tz] = await Promise.all([services.capture.listInbox(), getTz()]);
  return <InboxList items={items.map((i) => ({ id: i.id, raw: i.raw_text, at: i.captured_at, day: dateInTz(new Date(i.captured_at), tz) }))} />;
}
