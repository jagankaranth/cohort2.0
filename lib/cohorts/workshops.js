import "server-only";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/server";
import { titleParts, youtubeId, runtime, fileSize, COLOR_CYCLE } from "./format";
import { hostPhotos } from "./people";
import { FIXTURES, workshops as fxWorkshops, store as fx } from "./fixtures";

/* Workshops for the website and the member's pages.

   One shape (the "view") for every page, built here on the server. Anything
   that needs an account (the recording, the kit, the Meet link) is only put
   in the view when `viewer` is signed in, so it never reaches a signed-out
   browser at all.

   States, from the admin's status and the clock:
     upcoming   published, not started              (sign-ups open while spots are left)
     live       published, started, not finished
     ended      finished, no recording yet           ("Recording on its way")
     past       finished, recording added
     cancelled  the team cancelled it                (listed until its date) */

function sb() {
  return createAdminClient();
}

export function stateOf(row, now = Date.now()) {
  const start = row.date_time ? new Date(row.date_time).getTime() : null;
  const end = start == null ? null : start + (row.duration_mins || 120) * 60000;
  if (row.status === "cancelled") return "cancelled";
  if (start == null || now < start) return "upcoming";
  if (now < end) return "live";
  return youtubeId(row.recording_url) || row.recording_url ? "past" : "ended";
}

const SELECT = `
  id, slug, status, hidden, cohort_label, title, title_italic, tagline, poster_lines, summary, pitch,
  curriculum, date_time, duration_mins, capacity, banner_url, meet_link, dial_number, dial_pin,
  recording_url, recording_mins, chapters, cancelled_at,
  workshop_hosts ( position, hosts ( id, name, role, title, color, photo_url, portrait_url, photo_key ) ),
  workshop_testimonials ( position, name, role, quote, featured ),
  workshop_files ( id, position, title, line, file_url, file_name, size_bytes, pages )
`;

async function spotCounts() {
  if (FIXTURES) return { ...fx.spots };
  const { data, error } = await sb().rpc("workshop_spots");
  if (error) {
    console.error("[workshops] spot counts failed:", error.message);
    return {};
  }
  return Object.fromEntries((data || []).map((r) => [r.slug, r.taken]));
}

async function mySpots(viewer) {
  if (!viewer) return {};
  if (FIXTURES) return { ...(fx.mine[viewer.id] || {}) };
  const { data } = await sb()
    .from("enrollments")
    .select("workshop_slug, status, whatsapp, created_at")
    .eq("user_id", viewer.id);
  return Object.fromEntries((data || []).map((r) => [r.workshop_slug, r]));
}

function toView(row, { taken = 0, spot = null, viewer = null, now = Date.now() }) {
  const state = stateOf(row, now);
  const { head, italic } = titleParts(row.title, row.title_italic);
  const hosts = (row.workshop_hosts || [])
    .sort((a, b) => a.position - b.position)
    .map((l, i) => l.hosts && hostView(l.hosts, i))
    .filter(Boolean);
  const said = (row.workshop_testimonials || [])
    .sort((a, b) => (b.featured - a.featured) || a.position - b.position)
    .map((q, i) => ({ text: q.quote || "", name: q.name || "", who: q.role || "", color: ["grape", "sun", "cream", "lilac", "tom", "mint"][i % 6] }))
    .filter((q) => q.text);
  const files = (row.workshop_files || []).sort((a, b) => a.position - b.position);
  const signed = !!viewer;
  const hasSpot = !!spot && (spot.status === "REGISTERED" || spot.status === "ATTENDED");
  const yt = youtubeId(row.recording_url);
  const startMs = row.date_time ? new Date(row.date_time).getTime() : null;
  const dayOf = startMs != null && startMs - now < 24 * 3600e3 && state !== "past" && state !== "ended";

  return {
    id: row.id,
    slug: row.slug,
    state,
    title: row.title,
    head,
    italic,
    tag: row.tagline || "",
    lines: (row.poster_lines || []).map((x) => String(x || "").trim()).filter(Boolean),
    about: row.summary || row.pitch || "",
    covers: (row.curriculum || []).filter(Boolean),
    start: row.date_time,
    mins: row.duration_mins || 120,
    len: runtime(row.recording_mins || row.duration_mins),
    cap: row.capacity || 0,
    taken: Math.min(taken, row.capacity || taken),
    left: Math.max(0, (row.capacity || 0) - taken),
    cover: row.banner_url || "",
    hosts,
    said,
    kitCount: files.length,
    kit: files.map((f) => ({
      id: f.id,
      title: f.title,
      line: f.line || "",
      size: fileSize(f.size_bytes),
      // the file itself only for someone signed in
      url: signed ? `/api/kit/${f.id}` : null,
    })),
    hasRecording: !!(yt || row.recording_url),
    yt: signed ? yt : "",
    recordingUrl: signed && !yt ? row.recording_url || "" : "",
    chapters: Array.isArray(row.chapters) ? row.chapters : [],
    // the Meet link: someone with a spot, from the day before
    meet: hasSpot && dayOf ? row.meet_link || "" : "",
    dial: hasSpot && dayOf ? [row.dial_number, row.dial_pin].filter(Boolean).join(" · PIN ") : "",
    spot: signed && spot
      ? { status: spot.status, whatsapp: spot.whatsapp || "", saved: hasSpot, at: spot.created_at }
      : null,
  };
}

function hostView(h, i) {
  const color = h.color || ["#FFC83D", "#FF5A36", "#2BD99F", "#B9AAFF"][i % 4];
  return {
    id: h.id,
    name: h.name,
    short: (h.name || "").split(/\s+/)[0],
    role: h.role || h.title || "",
    color,
    ...hostPhotos(h),
  };
}

const loadRows = cache(async () => {
  if (FIXTURES) return fxWorkshops.filter((w) => w.status !== "draft");
  const read = (cols) => sb().from("workshops").select(cols).in("status", ["active", "cancelled"]).order("date_time", { ascending: false });
  let { data, error } = await read(SELECT);
  // Before supabase/poster-lines.sql has been run the column isn't there: show the site without it.
  if (error && /poster_lines/.test(error.message)) ({ data, error } = await read(SELECT.replace(" poster_lines,", "")));
  if (error) throw new Error(error.message);
  return data || [];
});

/* Every workshop the site lists: published or cancelled, not hidden.
   { coming: [...], past: [...] } — coming soonest first, past newest first. */
export async function listWorkshops(viewer) {
  const [rows, counts, spots] = await Promise.all([loadRows(), spotCounts(), mySpots(viewer)]);
  const now = Date.now();
  const all = rows
    .filter((r) => !r.hidden)
    .map((r) => toView(r, { taken: counts[r.slug] || 0, spot: spots[r.slug], viewer, now }));
  const coming = all
    .filter((w) => w.state === "upcoming" || w.state === "live" || (w.state === "cancelled" && new Date(w.start).getTime() > now))
    .sort((a, b) => new Date(a.start) - new Date(b.start));
  const past = all.filter((w) => w.state === "past" || w.state === "ended");
  return { coming, past };
}

/* One workshop by its page address, hidden ones included (the link still works). */
export async function getWorkshop(slug, viewer) {
  if (!/^[a-z0-9-]{1,80}$/.test(String(slug || ""))) return null;
  const rows = await loadRows();
  const row = rows.find((r) => r.slug === slug);
  if (!row) return null;
  const [counts, spots] = await Promise.all([spotCounts(), mySpots(viewer)]);
  return toView(row, { taken: counts[row.slug] || 0, spot: spots[row.slug], viewer });
}

export { COLOR_CYCLE };
