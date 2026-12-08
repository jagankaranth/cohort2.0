import "server-only";
import { createAdminClient } from "@/lib/supabase/server";
import { adminList } from "./viewer";
import { getSettings } from "./settings";
import { hostPhotos } from "./people";
import { youtubeId } from "./format";

/* Everything the admin shows, read with the service key and shaped the way the
   design's demo data was (Cohort-Admin/admin/assets/admin-data.js), so the
   ported engine (components/admin/engine.js) works on it unchanged:

   { today, ws:[workshop], team:[person], admins:[{email,added,by}], group, members:[member] }

   Only for admins: app/admin/page.jsx and app/admin/actions.js check first.
   Dates are India time, as YYYY-MM-DD; the start time as HH:MM. */

const TZ = "Asia/Kolkata";
const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const timeFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });

export const istDay = (iso) => (iso ? dayFmt.format(new Date(iso)) : "");
export const istTime = (iso) => (iso ? timeFmt.format(new Date(iso)) : "");
export const today = () => dayFmt.format(new Date());

/* "2026-10-17" + "15:00" → "2026-10-17T15:00:00+05:30" */
export function startOf(date, time) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ""))) return null;
  const t = /^\d{2}:\d{2}$/.test(String(time || "")) ? time : "19:00";
  return `${date}T${t}:00+05:30`;
}

export const STATUS_OUT = { draft: "draft", active: "published", cancelled: "cancelled" };
export const STATUS_IN = { draft: "draft", published: "active", cancelled: "cancelled" };
export const STAGE = { Student: "Student", Fresher: "Fresher", "Working professional": "Working" };

const baseName = (p) => decodeURIComponent(String(p || "").split("/").pop() || "");
const fileOut = (url) => (url ? { name: baseName(url), size: 0, src: url } : null);

/* Before supabase/poster-lines.sql has been run, the poster_lines column isn't there: read without it. */
async function readWorkshops(run) {
  let r = await run(WORKSHOP_COLS);
  if (r.error && /poster_lines/.test(r.error.message)) r = await run(WORKSHOP_COLS.replace(" poster_lines,", ""));
  return r;
}

export const WORKSHOP_COLS = `
  id, slug, status, hidden, cohort_label, title, title_italic, tagline, poster_lines, summary, curriculum,
  date_time, duration_mins, capacity, banner_url, email_banner_url, meet_link, dial_number, dial_pin,
  recording_url, recording_mins, chapters, announced_at, created_at,
  workshop_hosts ( position, host_id ),
  workshop_testimonials ( position, name, role, quote, featured ),
  workshop_files ( id, position, title, line, file_url, file_name, size_bytes )
`;

const ENROLL_COLS = "id, user_id, workshop_slug, status, whatsapp, created_at, updated_at, cancelled_at, removed_by, removed_at";

/* A draft saved before it had a title gets a placeholder address (draft-…); the editor shows it as empty. */
export const isPlaceholderSlug = (s) => /^draft-[a-z0-9]+$/.test(String(s || ""));

/* One workshop, with its sign-ups split the way the admin shows them:
   regs   signed up (st:'no' when rejected)
   left   cancelled their own spot on the site
   trash  removed by an admin (the Removed tab) */
export function workshopOut(row, enrolls = [], mails = []) {
  const regs = [], left = [], trash = [];
  for (const e of enrolls) {
    const m = e.user_id || `gone:${e.id}`;
    const base = { m, e: e.id, at: istDay(e.created_at), wa: e.whatsapp || "" };
    if (e.removed_by) trash.push({ ...base, st: e.status === "REJECTED" ? "no" : undefined, out: istDay(e.removed_at || e.updated_at), by: e.removed_by });
    else if (e.status === "CANCELLED") left.push({ ...base, cx: istDay(e.cancelled_at || e.updated_at) });
    else if (e.status === "REJECTED") regs.push({ ...base, st: "no" });
    else if (e.status === "REGISTERED" || e.status === "ATTENDED") regs.push(base);
  }
  const announce = mails.filter((x) => x.kind === "announce");
  return {
    id: row.id,
    cohort: row.cohort_label || "",
    status: STATUS_OUT[row.status] || "draft",
    title: row.title || "",
    it: row.title_italic || "",
    line: row.tagline || "",
    poster: (row.poster_lines || []).join("\n"),
    slug: row.status === "draft" && isPlaceholderSlug(row.slug) ? "" : row.slug || "",
    summary: row.summary || "",
    date: istDay(row.date_time),
    time: istTime(row.date_time) || "19:00",
    mins: row.duration_mins || 120,
    cap: row.capacity ?? null,
    hosts: (row.workshop_hosts || []).sort((a, b) => a.position - b.position).map((l) => l.host_id),
    get: (row.curriculum || []).length ? [...row.curriculum] : [""],
    meet: row.meet_link || "",
    dial: row.dial_number || "",
    pin: row.dial_pin || "",
    pic: fileOut(row.banner_url),
    mailPic: fileOut(row.email_banner_url),
    yt: youtubeId(row.recording_url),
    ytMins: row.recording_mins || 0,
    chapters: (Array.isArray(row.chapters) ? row.chapters : []).map((c) => [String(c?.t ?? c?.[0] ?? ""), String(c?.title ?? c?.[1] ?? "")]),
    files: (row.workshop_files || [])
      .sort((a, b) => a.position - b.position)
      .map((f) => ({ id: f.id, title: f.title || "", line: f.line || "", file: f.file_url ? { name: f.file_name || baseName(f.file_url), size: Number(f.size_bytes) || 0, src: f.file_url } : null })),
    quotes: (row.workshop_testimonials || [])
      .sort((a, b) => a.position - b.position)
      .map((q) => ({ text: q.quote || "", name: q.name || "", who: q.role || "" })),
    hidden: !!row.hidden,
    regs,
    left,
    trash,
    mails: mails
      .filter((x) => x.kind === "broadcast")
      .sort((a, b) => (a.sent_at < b.sent_at ? -1 : 1))
      .map((x) => ({ sub: x.subject, at: istDay(x.sent_at), n: x.recipients, by: x.sent_by || "" })),
    ann: row.announced_at ? { at: istDay(row.announced_at), n: announce.reduce((a, x) => a + (x.recipients || 0), 0) } : null,
    created: istDay(row.created_at),
  };
}

export function personOut(h) {
  const p = hostPhotos(h);
  return { key: h.id, name: h.name || "", role: h.role || h.title || "", color: h.color || "#B9AAFF", email: h.email || "", photo: p.clean || p.stamp || "" };
}

function via(user) {
  const ids = new Set((user?.identities || []).map((i) => i.provider));
  const app = user?.app_metadata?.providers || [];
  app.forEach((p) => ids.add(p));
  if (ids.has("google") && ids.has("email")) return "Google and email";
  if (ids.has("google")) return "Google";
  return "Email";
}

async function allUsers(sb) {
  const out = new Map();
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) {
      console.error("[admin] list users failed:", error.message);
      break;
    }
    for (const u of data?.users || []) out.set(u.id, u);
    if (!data?.users || data.users.length < 1000) break;
  }
  return out;
}

const must = (r, what) => {
  if (r.error) throw new Error(`${what}: ${r.error.message}`);
  return r.data || [];
};

/* One workshop as the admin shows it, after a save. */
export async function loadWorkshop(id) {
  const sb = createAdminClient();
  const row = must(await readWorkshops((cols) => sb.from("workshops").select(cols).eq("id", id).maybeSingle()), "read the workshop");
  if (!row || Array.isArray(row)) return null;
  const [enrolls, mails] = await Promise.all([
    sb.from("enrollments").select(ENROLL_COLS).eq("workshop_slug", row.slug).then((r) => must(r, "read sign-ups")),
    sb.from("workshop_emails").select("workshop_id, kind, subject, recipients, sent_at, sent_by").eq("workshop_id", id).then((r) => must(r, "read emails")),
  ]);
  return workshopOut(row, enrolls, mails);
}

export async function loadAdminData() {
  const sb = createAdminClient();
  const [rows, hosts, enrolls, mails, profiles, users, admins, settings] = await Promise.all([
    readWorkshops((cols) => sb.from("workshops").select(cols).order("date_time", { ascending: true, nullsFirst: false })).then((r) => must(r, "read workshops")),
    // select * so this still works before supabase/v3-admin.sql adds archived_at
    sb.from("hosts").select("*").order("created_at").then((r) => must(r, "read the team")),
    sb.from("enrollments").select(ENROLL_COLS).then((r) => must(r, "read sign-ups")),
    sb.from("workshop_emails").select("workshop_id, kind, subject, recipients, sent_at, sent_by").then((r) => must(r, "read emails")),
    sb.from("profiles").select("id, name, email, occupation, organisation, notify_new_workshops, last_whatsapp, created_at").then((r) => must(r, "read members")),
    allUsers(sb),
    adminList(),
    getSettings(),
  ]);

  const bySlug = {}, mailsBy = {};
  for (const e of enrolls) (bySlug[e.workshop_slug] ||= []).push(e);
  for (const m of mails) (mailsBy[m.workshop_id] ||= []).push(m);

  const members = profiles
    .filter((p) => users.size === 0 || users.has(p.id))
    .map((p) => {
      const u = users.get(p.id);
      return {
        id: p.id,
        name: (p.name || u?.user_metadata?.name || u?.user_metadata?.full_name || String(p.email || u?.email || "").split("@")[0] || "Member").trim(),
        email: p.email || u?.email || "",
        stage: STAGE[p.occupation] || "",
        place: p.organisation || "",
        notify: !!p.notify_new_workshops,
        joined: istDay(p.created_at || u?.created_at),
        seen: istDay(u?.last_sign_in_at || p.created_at),
        via: u ? via(u) : "",
        wa: p.last_whatsapp || "",
      };
    });

  return {
    today: today(),
    ws: rows.map((r) => workshopOut(r, bySlug[r.slug] || [], mailsBy[r.id] || [])),
    team: hosts.filter((h) => !h.archived_at).map(personOut),
    // people taken off the team still show on the workshops they taught
    former: hosts.filter((h) => h.archived_at).map(personOut),
    admins: admins.rows.map((a) => ({ email: a.email, added: istDay(a.added_at), by: a.added_by || "" })),
    group: settings.whatsapp,
    members,
  };
}
