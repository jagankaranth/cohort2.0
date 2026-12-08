import { createClient } from "@/lib/supabase/server";
import { json, body, OCCUPATIONS } from "@/lib/cohorts/auth-server";
import { FIXTURES } from "@/lib/cohorts/fixtures";

/* The sign-up answers for someone who signed up with Google (they answer after the account is made). */
export async function POST(request) {
  const b = await body(request);
  const occupation = OCCUPATIONS.includes(b.occupation) ? b.occupation : null;
  const organisation = String(b.organisation || "").trim().slice(0, 120) || null;
  if (FIXTURES) return json({ ok: true });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return json({ ok: false }, 401);
  const { error } = await supabase.from("profiles").update({ occupation, organisation }).eq("id", user.id);
  await supabase.auth.updateUser({ data: { cohorts_answered: true } });
  if (error) {
    console.error("[auth] answers failed:", error.message);
    return json({ ok: false }, 500);
  }
  return json({ ok: true });
}
