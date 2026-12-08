import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safePath, origin } from "@/lib/cohorts/auth-server";
import { FIXTURES } from "@/lib/cohorts/fixtures";

/* Continue with Google: off to Google, back through /auth/callback, then to ?next=.
   A brand-new account is sent to the sign-up questions first (see /auth/callback). */
export async function GET(request) {
  const url = new URL(request.url);
  const next = safePath(url.searchParams.get("next")) || "/me/workshops";
  if (FIXTURES) {
    const res = NextResponse.redirect(new URL("/login?step=questions&next=" + encodeURIComponent(next), url));
    res.cookies.set("cohorts-fx-as", "google", { path: "/", httpOnly: true, sameSite: "lax" });
    return res;
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin(request)}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data?.url) {
    console.error("[auth] google failed:", error?.message);
    return NextResponse.redirect(new URL("/login?error=google", url));
  }
  return NextResponse.redirect(data.url);
}
