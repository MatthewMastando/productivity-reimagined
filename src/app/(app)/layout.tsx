import { redirect } from "next/navigation";
import { MobileNav, Sidebar } from "@/components/sidebar";
import { getServices } from "@/lib/services";
import { createClient } from "@/lib/supabase/server";

async function signOut() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = await getServices();
  return (
    <div className="flex h-dvh">
      <Sidebar email={user.email ?? ""} signOut={signOut} />
      <main className="flex min-w-0 flex-1 flex-col overflow-y-auto pb-14 md:pb-0">{children}</main>
      <MobileNav />
    </div>
  );
}
