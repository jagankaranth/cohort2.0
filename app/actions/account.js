"use server";

import { createAdminClient, createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/cohorts/viewer";
import { FIXTURES, store } from "@/lib/cohorts/fixtures";

/* Small account settings saved from the member pages. Whose account comes from the session. */

export async function setNotify(on) {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Log in first.", login: true };
  const value = !!on;
  if (FIXTURES) {
    store.profiles[viewer.id] = { ...(store.profiles[viewer.id] || {}), notify: value };
    return { ok: true, on: value };
  }
  const { error } = await createAdminClient().from("profiles").update({ notify_new_workshops: value }).eq("id", viewer.id);
  if (error) {
    console.error("[account] notify failed:", error.message);
    return { ok: false, error: "We couldn’t save that. Try again?" };
  }
  return { ok: true, on: value };
}

const OCCUPATIONS = ["Student", "Fresher", "Working professional"];

/* Profile and reminders, saved together from the page's one Save button. */
export async function saveAccount({ name, occupation, organisation, notify }) {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Log in first.", login: true };
  const n = String(name || "").replace(/\s+/g, " ").trim().slice(0, 80);
  const occ = OCCUPATIONS.includes(occupation) ? occupation : null;
  const org = String(organisation || "").replace(/\s+/g, " ").trim().slice(0, 120);
  const fields = {};
  if (n.length < 2) fields.name = n ? "Type your full name." : "Type your name.";
  if (!org) fields.organisation = occupation === "Working professional" ? "Type where you work." : "Type the name of your college.";
  if (Object.keys(fields).length) return { ok: false, fields };

  if (FIXTURES) {
    store.profiles[viewer.id] = { ...(store.profiles[viewer.id] || {}), name: n, occupation: occ, organisation: org, notify: !!notify };
    return { ok: true };
  }
  const admin = createAdminClient();
  const { error } = await admin
    .from("profiles")
    .update({ name: n, occupation: occ, organisation: org, notify_new_workshops: !!notify, updated_at: new Date().toISOString() })
    .eq("id", viewer.id);
  if (error) {
    console.error("[account] save failed:", error.message);
    return { ok: false, error: "We couldn’t save your changes. Try again?" };
  }
  // keep the sign-in's copy of the name in step (emails and the old pages read it)
  await admin.auth.admin.updateUserById(viewer.id, { user_metadata: { ...(viewer.user?.user_metadata || {}), name: n } }).catch(() => {});
  return { ok: true };
}

/* "Change my password" / "Set a password too": a link by email that lands on /login?step=reset. */
export async function sendPasswordLink() {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Log in first.", login: true };
  if (FIXTURES) return { ok: true };
  const { headers } = await import("next/headers");
  const h = await headers();
  const site = process.env.NEXT_PUBLIC_SITE_URL || `${h.get("x-forwarded-proto") || "https"}://${h.get("host")}`;
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(viewer.email, {
    redirectTo: `${site}/auth/callback?next=${encodeURIComponent("/login?step=reset")}`,
  });
  if (error) {
    console.error("[account] password link failed:", error.message);
    return { ok: false, error: /rate|seconds/i.test(error.message) ? "We just sent one. Wait a minute, then try again." : "We couldn’t send the link. Try again?" };
  }
  return { ok: true };
}

/* Delete the account. They type their email to confirm; the server checks it again.
   Deleting the sign-in removes the profile (cascade); spots stay for the workshop's
   numbers with the name, email and number taken out (trigger anonymise_enrollments). */
export async function deleteAccount({ email }) {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Log in first.", login: true };
  if (String(email || "").trim().toLowerCase() !== String(viewer.email).toLowerCase()) {
    return { ok: false, field: "That isn’t the email on this account." };
  }
  if (viewer.isAdmin) return { ok: false, error: "Team accounts can’t be deleted here. Ask another admin to remove you first." };
  // The session is ended by the browser afterwards (endSession), not here: changing
  // cookies in a server action re-renders the page as signed out, which would skip
  // the "Your account is deleted" screen.
  if (FIXTURES) return { ok: true };
  const { error } = await createAdminClient().auth.admin.deleteUser(viewer.id);
  if (error) {
    console.error("[account] delete failed:", error.message);
    return { ok: false, error: "We couldn’t delete your account. Try again, or write to cohorts@rockpaperscissors.studio." };
  }
  return { ok: true };
}
