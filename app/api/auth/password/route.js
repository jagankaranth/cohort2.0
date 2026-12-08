import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { limited, json, tooMany, body, cleanEmail } from "@/lib/cohorts/auth-server";
import { FIXTURES, people } from "@/lib/cohorts/fixtures";

/* Log in with email and password. Sets the session cookie. */
export async function POST(request) {
  if (limited(request, "password", 10)) return tooMany();
  const b = await body(request);
  const email = cleanEmail(b.email);
  const password = String(b.password || "");
  if (!email || !password) return json({ ok: false, wrong: true }, 400);

  if (FIXTURES) {
    const who = Object.entries(people).find(([, p]) => p.email === email)?.[0] || (/^ananya/.test(email) ? "member" : null);
    if (!who || password !== "cohorts123") return json({ ok: false, wrong: true }, 401);
    const res = NextResponse.json({ ok: true, name: people[who].name });
    res.cookies.set("cohorts-fx-as", who, { path: "/", httpOnly: true, sameSite: "lax" });
    return res;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (/confirm/i.test(error.message)) return json({ ok: false, unconfirmed: true }, 401);
    return json({ ok: false, wrong: true }, 401);
  }
  const meta = data.user?.user_metadata || {};
  return json({ ok: true, name: meta.name || meta.full_name || "" });
}
