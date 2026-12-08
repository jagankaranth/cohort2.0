import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { FIXTURES } from "@/lib/cohorts/fixtures";

/* Ends the session on the server and clears the cookie. */
export async function POST() {
  const res = NextResponse.json({ ok: true });
  if (FIXTURES) {
    res.cookies.set("cohorts-fx-as", "guest", { path: "/", httpOnly: true, sameSite: "lax" });
    return res;
  }
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
  } catch (e) {
    console.error("[auth] signout:", e?.message || e);
  }
  return res;
}
