import { createClient } from "@/lib/supabase/server";
import { limited, json, tooMany, body, passwordOk } from "@/lib/cohorts/auth-server";
import { FIXTURES } from "@/lib/cohorts/fixtures";

/* Set a new password for the signed-in account (after a reset link, or "Change my password"). */
export async function POST(request) {
  if (limited(request, "reset", 8)) return tooMany();
  const { password } = await body(request);
  if (!passwordOk(password)) return json({ ok: false, error: "Use 8 or more characters, with a letter and a number." }, 400);
  if (FIXTURES) return json({ ok: true });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return json({ ok: false, error: "The link has expired. Ask for a new one." }, 401);
  const { error } = await supabase.auth.updateUser({ password: String(password) });
  if (error) {
    if (/different|same/i.test(error.message)) return json({ ok: false, error: "That’s the password you have now. Pick a new one." }, 400);
    console.error("[auth] update password failed:", error.message);
    return json({ ok: false, error: "We couldn’t save it just now. Try again?" }, 500);
  }
  return json({ ok: true });
}
