"use server";

import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/cohorts/viewer";
import { getWorkshop } from "@/lib/cohorts/workshops";
import { cleanPhone, checkPhone } from "@/lib/cohorts/phone";
import { spotSavedEmail, send } from "@/lib/cohorts/emails";
import { recordRegistration } from "@/lib/sheets";
import { FIXTURES, store } from "@/lib/cohorts/fixtures";

/* Saving and cancelling a spot. Who the spot belongs to comes from the session,
   never from the browser; the browser only sends the page address and the number.
   The database function take_spot() counts the spots and saves the row in one
   locked transaction (supabase/v2.sql), so the last spot can only go once. */

const SLUG = /^[a-z0-9-]{1,80}$/;

function result(w) {
  return { ok: true, spot: w.spot, left: w.left, taken: w.taken };
}

export async function saveSpot({ slug, whatsapp }) {
  if (!SLUG.test(String(slug || ""))) return { ok: false, error: "We couldn’t find that workshop." };
  const number = cleanPhone(whatsapp).trim();
  const bad = checkPhone(number);
  if (bad) return { ok: false, field: bad };

  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Log in first, then save your spot.", login: true };

  const before = await getWorkshop(slug, viewer);
  if (!before || before.state !== "upcoming") return { ok: false, error: "This workshop isn’t taking sign-ups." };
  const wasSaved = !!before.spot?.saved;

  if (FIXTURES) {
    if (!wasSaved && before.left <= 0) return { ok: false, full: true, error: "Every spot is taken." };
    store.mine[viewer.id] ||= {};
    store.mine[viewer.id][slug] = { workshop_slug: slug, status: "REGISTERED", whatsapp: number, created_at: new Date().toISOString() };
    if (!wasSaved) store.spots[slug] = (store.spots[slug] || 0) + 1;
    store.profiles[viewer.id] = { ...(store.profiles[viewer.id] || {}), whatsapp: number };
    return result(await getWorkshop(slug, viewer));
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("take_spot", { p_slug: slug, p_whatsapp: number });
  if (error) {
    if (error.code === "P0003" || /full/.test(error.message)) return { ok: false, full: true, error: "Every spot is taken." };
    if (error.code === "P0002" || /declined/.test(error.message))
      return { ok: false, error: "We couldn’t save a spot for you on this one. Write to cohorts@rockpaperscissors.studio if that’s a mistake." };
    if (error.code === "P0001") return { ok: false, error: "This workshop isn’t taking sign-ups." };
    console.error("[spot] take_spot failed:", error.message);
    return { ok: false, error: "We couldn’t save your spot. Try again?" };
  }

  const w = await getWorkshop(slug, viewer);
  if (!wasSaved) {
    const mail = await send(viewer.email, spotSavedEmail({ name: viewer.name, w }), `spot-${slug}-${viewer.id}`);
    if (!mail.ok && !mail.skipped) console.error(`[spot] saved for ${slug}, but the email didn’t send`);
  }
  await recordRegistration({ slug, workshopTitle: w.title, name: viewer.name, email: viewer.email, whatsapp: number, status: "REGISTERED" });
  return result(w);
}

export async function cancelSpot({ slug }) {
  if (!SLUG.test(String(slug || ""))) return { ok: false, error: "We couldn’t find that workshop." };
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Log in first.", login: true };

  if (FIXTURES) {
    const mine = store.mine[viewer.id]?.[slug];
    if (mine && mine.status === "REGISTERED") {
      mine.status = "CANCELLED";
      store.spots[slug] = Math.max(0, (store.spots[slug] || 1) - 1);
    }
    return result(await getWorkshop(slug, viewer));
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_enrollment", { p_slug: slug });
  if (error) {
    console.error("[spot] cancel failed:", error.message);
    return { ok: false, error: "We couldn’t cancel your spot. Try again?" };
  }
  const w = await getWorkshop(slug, viewer);
  await recordRegistration({ slug, workshopTitle: w?.title || slug, name: viewer.name, email: viewer.email, whatsapp: w?.spot?.whatsapp || "", status: "CANCELLED" });
  return w ? result(w) : { ok: true };
}
