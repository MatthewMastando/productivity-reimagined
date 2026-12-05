import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createServices } from "@/services";
import { googleConfig } from "./google";

/** Services for the current request, bound to the signed-in user. */
export const getServices = cache(async () => {
  const db = await createClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect("/login");
  return { services: createServices(db, { google: googleConfig() }), user };
});
