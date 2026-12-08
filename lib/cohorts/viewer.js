import "server-only";
import { cache } from "react";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { adminEmails } from "@/lib/admin";
import { cookies } from "next/headers";
import { FIXTURES, fxViewer } from "./fixtures";

/* Who is looking at this page. Read once per request.

   Admins come from the public.admins table (Settings in the admin). While that
   table is empty, the ADMIN_EMAILS list (lib/admin.js) stands in, so a fresh
   project is never locked out. Either way the account must have confirmed its
   email, or anyone could sign up with an admin's address before they do. */

function service() {
  try {
    return createAdminClient();
  } catch {
    return null;
  }
}

export const adminList = cache(async () => {
  if (FIXTURES) return { rows: [{ email: "nikhil@rockpaperscissors.studio", added_at: "2026-08-02", added_by: "vivin@rockpaperscissors.studio" }, { email: "vivin@rockpaperscissors.studio", added_at: "2026-08-01", added_by: null }], fromTable: true };
  const sb = service();
  if (sb) {
    const { data, error } = await sb.from("admins").select("email, added_at, added_by").order("added_at");
    if (!error && data && data.length) return { rows: data, fromTable: true };
    if (error && !/does not exist|schema cache/i.test(error.message)) {
      console.error("[admins] read failed:", error.message);
    }
  }
  return { rows: adminEmails().map((email) => ({ email, added_at: null, added_by: null })), fromTable: false };
});

export async function isAdminEmail(email) {
  const e = String(email || "").trim().toLowerCase();
  if (!e) return false;
  const { rows } = await adminList();
  return rows.some((r) => r.email === e);
}

export async function isAdminUser(user) {
  if (!user || !(user.email_confirmed_at || user.confirmed_at)) return false;
  return isAdminEmail(user.email);
}

function signsInWith(user) {
  const ids = (user.identities || []).map((i) => i.provider);
  if (ids.includes("google") && !ids.includes("email")) return "google";
  if (ids.includes("google")) return "both";
  return "email";
}

/* { user, profile, isAdmin, via } or null when signed out. */
export const getViewer = cache(async () => {
  if (FIXTURES) return fxViewer((await cookies()).get("cohorts-fx-as")?.value || "guest");
  let supabase;
  try {
    supabase = await createClient();
  } catch {
    return null;
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("name, email, occupation, organisation, notify_new_workshops, last_whatsapp, created_at")
    .eq("id", user.id)
    .maybeSingle();

  const name = (profile?.name || user.user_metadata?.name || user.user_metadata?.full_name || "").trim();
  return {
    user,
    id: user.id,
    email: user.email,
    name,
    profile: profile || {},
    via: signsInWith(user),
    joined: profile?.created_at || user.created_at,
    isAdmin: await isAdminUser(user),
  };
});

/* What the browser may know about the viewer. Never the user object itself. */
export function publicViewer(v) {
  if (!v) return null;
  return {
    name: v.name,
    email: v.email,
    via: v.via,
    isAdmin: v.isAdmin,
    occupation: v.profile.occupation || "",
    organisation: v.profile.organisation || "",
    notify: !!v.profile.notify_new_workshops,
    whatsapp: v.profile.last_whatsapp || "",
    joined: v.joined,
  };
}
