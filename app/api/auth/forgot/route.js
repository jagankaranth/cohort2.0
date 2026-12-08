import { createClient } from "@/lib/supabase/server";
import { limited, json, tooMany, body, cleanEmail, origin } from "@/lib/cohorts/auth-server";
import { FIXTURES } from "@/lib/cohorts/fixtures";

/* Send a reset link. The link signs them in through /auth/callback and lands on /login?step=reset.
   Always answers ok, so it never says whether an account exists. */
export async function POST(request) {
  if (limited(request, "forgot", 5)) return tooMany();
  const email = cleanEmail((await body(request)).email);
  if (!email) return json({ ok: false, error: "That doesn’t look like an email." }, 400);
  if (!FIXTURES) {
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin(request)}/auth/callback?next=${encodeURIComponent("/login?step=reset")}`,
    });
    if (error) console.error("[auth] reset link failed:", error.message);
  }
  return json({ ok: true });
}
