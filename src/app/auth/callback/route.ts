import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { googleConfig } from "@/lib/google";
import { createServices } from "@/services";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Google only hands over a refresh token when calendar access was just granted.
      const refreshToken = data.session?.provider_refresh_token;
      const google = googleConfig();
      if (refreshToken && google) {
        try {
          await createServices(supabase, { google }).sources.connectGoogle(refreshToken);
        } catch (err) {
          console.error("connect google calendar", err);
        }
      }
      return NextResponse.redirect(`${origin}/`);
    }
  }
  return NextResponse.redirect(`${origin}/login?error=auth`);
}
