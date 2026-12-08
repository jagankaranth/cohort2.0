"use client";

import { createClient } from "@/lib/supabase/client";

/* Ends the session in the browser and on the server (the cookie is cleared).
   `gone`: the account was just deleted, so Supabase would refuse to end its session (403)
   and only the server's cookie clearing is needed. */
export async function endSession({ gone = false } = {}) {
  try {
    if (!gone && process.env.NEXT_PUBLIC_SUPABASE_URL) await createClient().auth.signOut({ scope: "local" });
  } catch (e) {
    console.error("[signout]", e);
  }
  try {
    await fetch("/api/auth/signout", { method: "POST" });
  } catch {}
}

/* Sign out, then go to the home page, replacing this page in the history so Back
   can't return to a signed-in page. */
export async function signOut(to = "/") {
  await endSession();
  location.replace(to);
}
