import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { siteOrigin, requestOrigin } from "@/lib/site-url";
import { safeNext } from "@/lib/safe-next";

/* Where Google, email confirmation and password-reset links come back to.
   Exchanges the code for a session cookie, then goes on to ?next=.
   Someone who has just made an account with Google answers the sign-up questions first
   (/login?step=questions), the same three questions an email sign-up gets. */
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const origin = siteOrigin(requestOrigin(request));
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"), "/me/workshops");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const { data: { user } } = await supabase.auth.getUser();
      const meta = user?.user_metadata || {};
      const google = (user?.identities || []).some((i) => i.provider === "google");
      const fresh = user && Date.now() - new Date(user.created_at).getTime() < 15 * 60_000;
      if (google && fresh && !meta.occupation && !meta.cohorts_answered && !next.startsWith("/login")) {
        return NextResponse.redirect(`${origin}/login?step=questions&next=${encodeURIComponent(next)}`);
      }
      return NextResponse.redirect(`${origin}${next}`);
    }
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
