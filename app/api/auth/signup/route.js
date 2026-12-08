import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { limited, json, tooMany, body, cleanEmail, safePath, origin, passwordOk, OCCUPATIONS } from "@/lib/cohorts/auth-server";
import { FIXTURES } from "@/lib/cohorts/fixtures";

/* Make an account at the end of the sign-up conversation, with its answers.
   { ok, session: true } when they're signed in now, or { ok, confirm: true } when Supabase
   wants them to confirm their email first (the link comes back through /auth/callback). */
export async function POST(request) {
  if (limited(request, "signup", 6)) return tooMany();
  const b = await body(request);
  const email = cleanEmail(b.email);
  const name = String(b.name || "").trim().slice(0, 80);
  const occupation = OCCUPATIONS.includes(b.occupation) ? b.occupation : "";
  const organisation = String(b.organisation || "").trim().slice(0, 120);
  if (!email) return json({ ok: false, error: "That doesn’t look like an email." }, 400);
  if (!name) return json({ ok: false, error: "Type the name you’d like us to use." }, 400);
  if (!passwordOk(b.password)) return json({ ok: false, error: "Use 8 or more characters, with a letter and a number." }, 400);

  if (FIXTURES) {
    const res = NextResponse.json({ ok: true, session: true });
    res.cookies.set("cohorts-fx-as", "new", { path: "/", httpOnly: true, sameSite: "lax" });
    return res;
  }

  const next = safePath(b.next) || "/me/workshops";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: String(b.password),
    options: {
      data: { name, occupation, organisation, terms_accepted_at: new Date().toISOString() },
      emailRedirectTo: `${origin(request)}/auth/callback?next=${encodeURIComponent("/login?welcome&next=" + encodeURIComponent(next))}`,
    },
  });
  if (error) {
    if (/registered|exists/i.test(error.message)) return json({ ok: false, exists: true, error: "There’s already an account with this email. Log in instead?" }, 409);
    console.error("[auth] signup failed:", error.message);
    return json({ ok: false, error: "We couldn’t make your account just now. Try again?" }, 500);
  }
  // Supabase answers a sign-up for an existing email with a user that has no identities.
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return json({ ok: false, exists: true, error: "There’s already an account with this email. Log in instead?" }, 409);
  }
  return json({ ok: true, session: !!data.session, confirm: !data.session });
}
