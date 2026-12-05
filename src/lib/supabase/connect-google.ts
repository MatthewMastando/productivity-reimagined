"use client";
import { createClient } from "./client";

/** Ask Google for calendar access. Comes back through /auth/callback, which stores the grant. */
export function connectGoogleCalendar() {
  return createClient().auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
      scopes: "https://www.googleapis.com/auth/calendar.events",
      queryParams: { access_type: "offline", prompt: "consent" },
    },
  });
}
