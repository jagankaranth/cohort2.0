import { createAdminClient } from "@/lib/supabase/server";
import { limited, json, tooMany, body, cleanEmail } from "@/lib/cohorts/auth-server";
import { FIXTURES, people } from "@/lib/cohorts/fixtures";

/* Is there an account for this email? { kind: "none" | "email" | "google" }.
   The chat sign-in uses it to say "Welcome back" or "You're new here". Nothing else is returned. */
export async function POST(request) {
  if (limited(request, "lookup", 15)) return tooMany();
  const email = cleanEmail((await body(request)).email);
  if (!email) return json({ ok: false, error: "That doesn’t look like an email." }, 400);
  if (FIXTURES) {
    const p = Object.values(people).find((x) => x.email === email);
    return json({ ok: true, kind: p ? p.via : /^ananya/.test(email) ? "email" : "none" });
  }
  const { data, error } = await createAdminClient().rpc("account_kind", { p_email: email });
  if (error) {
    console.error("[auth] lookup failed:", error.message);
    return json({ ok: false, error: "We couldn’t check that just now. Try again?" }, 500);
  }
  return json({ ok: true, kind: data || "none" });
}
