"use server";

import { randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/server";
import { getViewer, adminList } from "@/lib/cohorts/viewer";
import { adminEmails } from "@/lib/admin";
import { saveUpload, removeUpload } from "@/lib/uploads";
import { youtubeId } from "@/lib/cohorts/format";
import { announceEmail, cancelledEmail, broadcastEmail, sendToMany } from "@/lib/cohorts/emails";
import { mailConfigured } from "@/lib/mail";
import { loadAdminData, loadWorkshop, personOut, startOf, STATUS_IN, isPlaceholderSlug } from "@/lib/cohorts/admin-data";

/* Every change the admin makes. Each one checks, on the server, that the person
   signed in is on the admin list; the browser's word for it counts for nothing.
   Each answers { ok: true, ... } or { ok: false, error } with a sentence the
   admin page shows as it is. */

const SORRY = "That didn’t save. Try again in a moment.";
const no = (error) => ({ ok: false, error });
const sb = () => createAdminClient();

async function admin() {
  const v = await getViewer();
  if (!v || !v.isAdmin) return null;
  return v;
}

function oops(where, error) {
  console.error(`[admin] ${where}:`, error?.message || error);
  return no(SORRY);
}

const str = (v, max = 400) => String(v ?? "").trim().slice(0, max);
const okMail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) && s.length <= 254;
const okMeet = (s) => /^(https?:\/\/)?meet\.google\.com\/[a-z]{3,4}-[a-z]{4}-[a-z]{3,4}\/?$/i.test(String(s || "").trim());
const UPLOADED = (kind) => new RegExp(`^/uploads/${kind}/[a-z0-9][a-z0-9._-]{0,120}$`, "i");
const slugify = (s) => String(s || "").toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
const meetUrl = (s) => { const t = String(s || "").trim(); return t ? (/^https?:\/\//.test(t) ? t : `https://${t}`) : null; };

/* ---------- reading ---------- */

export async function load() {
  if (!(await admin())) return no("Sign in again to open admin.");
  try {
    return { ok: true, data: await loadAdminData() };
  } catch (e) {
    return oops("load", e);
  }
}

/* ---------- uploads: cover and email pictures (under 1 MB), kit PDFs (under 20 MB), team photos (under 1 MB) ---------- */

const KINDS = {
  workshops: { types: { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }, max: 1e6, what: "picture" },
  mentors: { types: { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }, max: 1e6, what: "photo" },
  resources: { types: { "application/pdf": "pdf" }, max: 2e7, what: "PDF" },
};

/* The first bytes say what the file really is, whatever its name says. */
function sniff(buf) {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
  if (buf.slice(0, 4).toString() === "RIFF" && buf.slice(8, 12).toString() === "WEBP") return "image/webp";
  if (buf.slice(0, 5).toString() === "%PDF-") return "application/pdf";
  return "";
}

export async function uploadFile(form) {
  if (!(await admin())) return no("Sign in again to upload.");
  const kind = String(form?.get?.("kind") || "");
  const file = form?.get?.("file");
  const k = KINDS[kind];
  if (!k || !file || typeof file.arrayBuffer !== "function") return no("That file couldn’t be uploaded.");
  if (file.size > k.max) return no(`This ${k.what} is too big. It needs to be under ${k.max >= 1e7 ? "20 MB" : "1 MB"}.`);
  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniff(buf);
  const ext = k.types[type];
  if (!ext) return no(kind === "resources" ? "Use a PDF file." : "Use a JPG, PNG or WebP picture.");
  try {
    const path = await saveUpload(kind, `${Date.now()}-${randomBytes(4).toString("hex")}.${ext}`, buf);
    return { ok: true, path };
  } catch (e) {
    return oops("upload", e);
  }
}

/* ---------- workshops ---------- */

/* What has to be there before a workshop can be published. Same list as the editor's checklist. */
function missing(w, start) {
  const m = [];
  if (str(w.title).length < 2) m.push("a title");
  if (!start) m.push("a date");
  else if (new Date(start).getTime() <= Date.now()) m.push("a date that’s still ahead");
  if (!w.hosts.length) m.push("who’s teaching");
  if (!str(w.summary)) m.push("what it’s about");
  if (!okMeet(w.meet)) m.push("the Google Meet link");
  if (!w.pic?.src) m.push("a cover");
  return m;
}

async function taken(db, slug) {
  const { count } = await db.from("enrollments").select("id", { count: "exact", head: true }).eq("workshop_slug", slug).in("status", ["REGISTERED", "ATTENDED"]).is("removed_by", null);
  return count || 0;
}

/* For the emails: the few fields lib/cohorts/emails.js reads. */
const mailView = (row) => ({ title: row.title, start: row.date_time, slug: row.slug, about: row.summary || "", cover: row.email_banner_url || row.banner_url || "", hosts: [] });

export async function saveWorkshop({ w, isNew } = {}) {
  const me = await admin();
  if (!me) return no("Sign in again to save.");
  if (!w || typeof w !== "object") return no(SORRY);
  const db = sb();

  let before = null;
  if (!isNew) {
    const { data, error } = await db.from("workshops").select("id, slug, status, date_time, capacity, banner_url, email_banner_url, recording_url, announced_at, workshop_files ( file_url )").eq("id", String(w.id || "")).maybeSingle();
    if (error) return oops("read before save", error);
    if (!data) return no("This workshop was deleted. Go back to All workshops.");
    before = data;
  }

  const was = before?.status || "draft";
  const want = STATUS_IN[w.status] || "draft";
  const hosts = (Array.isArray(w.hosts) ? w.hosts : []).map(String).filter((h) => /^[0-9a-f-]{36}$/i.test(h)).slice(0, 12);
  const start = startOf(w.date, w.time);
  const happened = before?.date_time && new Date(before.date_time).getTime() + 60000 * (Number(w.mins) || 120) <= Date.now();
  const n = before ? await taken(db, before.slug) : 0;

  /* status changes the editor offers: publish a draft, move one with no sign-ups back to drafts, cancel one */
  if (want !== was) {
    const fine = (was === "draft" && want === "active") || (was === "active" && (want === "draft" || want === "cancelled"));
    if (!fine) return no("That change isn’t possible for this workshop.");
    if (was === "active" && want === "draft" && n > 0) return no("People have signed up, so it can’t go back to drafts. Cancel it instead.");
  }
  if (want === "active" && was === "draft") {
    const m = missing({ ...w, hosts }, start);
    if (m.length) return no(`Add ${m.join(", ")} first.`);
  }

  /* the page address: fixed once published */
  let slug = str(w.slug, 80).toLowerCase();
  if (was !== "draft") slug = before.slug;
  else {
    if (!slug && want === "active") slug = slugify(w.title);
    if (slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return no("Use small letters, numbers and dashes in the page address.");
    if (!slug) slug = before && isPlaceholderSlug(before.slug) ? before.slug : `draft-${randomBytes(4).toString("hex")}`;
    const { data: clash } = await db.from("workshops").select("id").eq("slug", slug).neq("id", before?.id || "00000000-0000-0000-0000-000000000000").maybeSingle();
    if (clash) return no("Another workshop uses this page address. Change a word.");
  }

  const cap = Math.floor(Number(w.cap));
  if (!(cap >= 1 && cap <= 2000)) return no("Add how many spots there are, like 100.");
  if (want === "active" && cap < n) return no(`${n} people have a spot already. Pick ${n} or more spots.`);
  if (str(w.meet) && !okMeet(w.meet)) return no("That isn’t a Google Meet link. It looks like https://meet.google.com/abc-defg-hij");

  const pic = w.pic?.src && UPLOADED("workshops").test(w.pic.src) ? w.pic.src : w.pic?.src && w.pic.src === before?.banner_url ? before.banner_url : null;
  const mailPic = w.mailPic?.src && (UPLOADED("workshops").test(w.mailPic.src) || w.mailPic.src === before?.email_banner_url) ? w.mailPic.src : null;
  const yt = youtubeId(w.yt);
  // a recording that isn't on YouTube (an older link) stays unless it's replaced
  const recording = yt ? `https://youtu.be/${yt}` : before?.recording_url && !youtubeId(before.recording_url) ? before.recording_url : null;

  const row = {
    status: want,
    cohort_label: str(w.cohort, 40) || null,
    title: str(w.title, 80),
    title_italic: str(w.it, 80) || null,
    tagline: str(w.line, 40) || null,
    poster_lines: String(w.poster || "").split(/\r?\n/).map((x) => str(x, 40)).filter(Boolean).slice(0, 4),
    slug,
    summary: str(w.summary, 320) || null,
    curriculum: (Array.isArray(w.get) ? w.get : []).map((x) => str(x, 200)).filter(Boolean).slice(0, 12),
    date_time: happened ? before.date_time : start,
    duration_mins: [45, 60, 90, 120, 150, 180].includes(Number(w.mins)) ? Number(w.mins) : 120,
    capacity: cap,
    meet_link: meetUrl(w.meet),
    dial_number: str(w.dial, 40) || null,
    dial_pin: str(w.pin, 40) || null,
    banner_url: pic,
    email_banner_url: mailPic,
    recording_url: recording,
    chapters: (Array.isArray(w.chapters) ? w.chapters : [])
      .map((c) => ({ t: str(c?.[0], 12), title: str(c?.[1], 120) }))
      .filter((c) => /^(\d{1,2}:)?\d{1,2}:\d{2}$/.test(c.t) && c.title)
      .slice(0, 60),
    hidden: !!w.hidden,
    updated_by: me.email,
    updated_at: new Date().toISOString(),
  };
  if (want === "active" && was === "draft") row.published_at = new Date().toISOString();
  if (want === "cancelled" && was !== "cancelled") { row.cancelled_at = new Date().toISOString(); row.cancelled_by = me.email; }

  let id = before?.id;
  {
    const run = (r) => (isNew
      ? db.from("workshops").insert({ ...r, created_by: me.email }).select("id").single()
      : db.from("workshops").update(r).eq("id", id).select("id").single());
    let { data, error } = await run(row);
    // Before supabase/poster-lines.sql has been run, save everything except the title line breaks.
    if (error && /poster_lines/.test(error.message)) {
      const { poster_lines: _skip, ...rest } = row;
      ({ data, error } = await run(rest));
    }
    if (error) {
      if (error.code === "23514" && /title/.test(error.message)) return no("Give it a title first (two letters or more), then save.");
      if (error.code === "23505") return no("Another workshop uses this page address. Change a word.");
      return oops("save workshop", error);
    }
    id = data.id;
  }

  /* who's teaching, the testimonials and the kit: replaced as a whole, in the editor's order */
  try {
    const step = async (r, what) => { const { error } = await r; if (error) throw new Error(`${what}: ${error.message}`); };
    await step(db.from("workshop_hosts").delete().eq("workshop_id", id), "clear hosts");
    if (hosts.length) await step(db.from("workshop_hosts").insert(hosts.map((host_id, position) => ({ workshop_id: id, host_id, position }))), "add hosts");

    const quotes = (Array.isArray(w.quotes) ? w.quotes : []).map((q) => ({ quote: str(q?.text, 600), name: str(q?.name, 80), role: str(q?.who, 80) })).filter((q) => q.quote);
    await step(db.from("workshop_testimonials").delete().eq("workshop_id", id), "clear quotes");
    if (quotes.length) await step(db.from("workshop_testimonials").insert(quotes.map((q, position) => ({ ...q, workshop_id: id, position, featured: position < 4, created_by: me.email }))), "add quotes");

    const oldFiles = new Set((before?.workshop_files || []).map((f) => f.file_url));
    const files = (Array.isArray(w.files) ? w.files : [])
      .filter((f) => f?.file?.src && (UPLOADED("resources").test(f.file.src) || oldFiles.has(f.file.src)))
      .map((f, position) => ({ workshop_id: id, position, title: str(f.title, 80) || "The kit", line: str(f.line, 160) || null, file_url: f.file.src, file_name: str(f.file.name, 120) || null, size_bytes: Number(f.file.size) || null, created_by: me.email }));
    await step(db.from("workshop_files").delete().eq("workshop_id", id), "clear kit");
    if (files.length) await step(db.from("workshop_files").insert(files), "add kit");

    /* files that were replaced or removed go from storage too */
    const keep = new Set([row.banner_url, row.email_banner_url, ...files.map((f) => f.file_url)]);
    for (const old of [before?.banner_url, before?.email_banner_url, ...oldFiles]) if (old && !keep.has(old)) await removeUpload(old);
  } catch (e) {
    return oops("save workshop parts", e);
  }

  /* emails that go with a status change */
  let sent = 0, failed = 0, mailOff = false;
  const { data: saved } = await db.from("workshops").select("id, slug, title, summary, date_time, banner_url, email_banner_url, announced_at").eq("id", id).single();

  if (want === "active" && was === "draft" && !saved.announced_at) {
    const { data: fans } = await db.from("profiles").select("email, name").eq("notify_new_workshops", true).not("email", "is", null);
    if (fans?.length) {
      if (!mailConfigured()) mailOff = true;
      else {
        const r = await sendToMany(fans, (p) => announceEmail({ name: p.name, w: mailView(saved) }), `announce-${id}`);
        sent = r.sent; failed = r.failed;
        if (r.error) mailOff = true;
      }
    }
    if (!mailOff) {
      await db.from("workshops").update({ announced_at: new Date().toISOString() }).eq("id", id);
      if (sent) await db.from("workshop_emails").insert({ workshop_id: id, kind: "announce", subject: `New workshop: ${saved.title}`, recipients: sent, sent_by: me.email });
    }
  }

  if (want === "cancelled" && was !== "cancelled") {
    const { data: people } = await db.from("enrollments").select("email, name").eq("workshop_slug", saved.slug).in("status", ["REGISTERED", "ATTENDED"]).is("removed_by", null).not("email", "is", null);
    if (people?.length) {
      if (!mailConfigured()) mailOff = true;
      else {
        const r = await sendToMany(people, (p) => cancelledEmail({ name: p.name, w: mailView(saved) }), `cancelled-${id}`);
        sent = r.sent; failed = r.failed;
        if (r.error) mailOff = true;
        if (sent) await db.from("workshop_emails").insert({ workshop_id: id, kind: "cancelled", subject: `Cancelled: ${saved.title}`, recipients: sent, sent_by: me.email });
      }
    }
  }

  try {
    return { ok: true, w: await loadWorkshop(id), sent, failed, mailOff };
  } catch (e) {
    return oops("read after save", e);
  }
}

export async function deleteDraft({ id } = {}) {
  if (!(await admin())) return no("Sign in again to delete.");
  const db = sb();
  const { data: w, error } = await db.from("workshops").select("id, status, banner_url, email_banner_url, workshop_files ( file_url )").eq("id", String(id || "")).maybeSingle();
  if (error) return oops("read draft", error);
  if (!w) return { ok: true };
  if (w.status !== "draft") return no("Only a draft can be deleted.");
  const { error: del } = await db.from("workshops").delete().eq("id", w.id).eq("status", "draft");
  if (del) return oops("delete draft", del);
  for (const f of [w.banner_url, w.email_banner_url, ...(w.workshop_files || []).map((x) => x.file_url)]) if (f) await removeUpload(f);
  return { ok: true };
}

/* ---------- sign-ups: reject, approve, remove, put back ---------- */

export async function setSignup({ wid, e, to, st } = {}) {
  const me = await admin();
  if (!me) return no("Sign in again to change sign-ups.");
  const db = sb();
  const [{ data: w }, { data: row }] = await Promise.all([
    db.from("workshops").select("slug").eq("id", String(wid || "")).maybeSingle(),
    db.from("enrollments").select("id, workshop_slug, status, removed_by").eq("id", String(e || "")).maybeSingle(),
  ]);
  if (!w || !row || row.workshop_slug !== w.slug) return no("That sign-up isn’t there any more. The page will refresh.");

  const now = new Date().toISOString();
  let patch;
  if (to === "no") patch = { status: "REJECTED", removed_by: null, removed_at: null };
  else if (to === "yes") patch = { status: "REGISTERED", removed_by: null, removed_at: null };
  // removed: off the list and not counted; a rejected person stays rejected underneath, so Put back knows
  else if (to === "out") patch = { status: row.status === "REJECTED" ? "REJECTED" : "CANCELLED", removed_by: me.email, removed_at: now };
  else if (to === "back") patch = { status: st === "no" ? "REJECTED" : "REGISTERED", removed_by: null, removed_at: null, cancelled_at: null };
  else return no(SORRY);

  const { error } = await db.from("enrollments").update({ ...patch, updated_at: now }).eq("id", row.id);
  if (error) return oops("set sign-up", error);
  return { ok: true };
}

/* ---------- Email everyone: approved people who signed up, one copy each ---------- */

export async function broadcast({ wid, subject, message } = {}) {
  const me = await admin();
  if (!me) return no("Sign in again to send.");
  const sub = str(subject, 150), msg = String(message ?? "").trim().slice(0, 8000);
  if (!sub || !msg) return no("Add a subject and a message.");
  if (!mailConfigured()) return no("Email isn’t set up on the site yet, so nothing was sent. See docs/SETUP-EMAIL-AND-SUPABASE.md.");
  const db = sb();
  const { data: w } = await db.from("workshops").select("id, slug, title, summary, date_time, banner_url, email_banner_url").eq("id", String(wid || "")).maybeSingle();
  if (!w) return no("This workshop was deleted.");
  const { data: people, error } = await db.from("enrollments").select("email, name").eq("workshop_slug", w.slug).in("status", ["REGISTERED", "ATTENDED"]).is("removed_by", null).not("email", "is", null);
  if (error) return oops("read recipients", error);
  if (!people?.length) return no("Nobody approved has signed up, so there’s nobody to email.");
  const r = await sendToMany(people, (p) => broadcastEmail({ name: p.name, w: mailView(w), subject: sub, message: msg }));
  if (r.error) return no("The email couldn’t be sent: the mailbox refused to sign in. Check the Gmail settings.");
  if (!r.sent) return no("None of the emails went through. Try again in a moment.");
  await db.from("workshop_emails").insert({ workshop_id: w.id, kind: "broadcast", subject: sub, recipients: r.sent, sent_by: me.email });
  return { ok: true, sent: r.sent, failed: r.failed };
}

/* ---------- Team (the hosts table) ---------- */

const COLORS = ["#FFC83D", "#B9AAFF", "#2BD99F", "#FF5A36"];

export async function saveHost({ key, name, role, email, color, photoUrl } = {}) {
  const me = await admin();
  if (!me) return no("Sign in again to save.");
  const nm = str(name, 80), em = str(email, 254).toLowerCase();
  if (nm.length < 2) return no("Add their name.");
  if (!okMail(em)) return no("Add a work email like name@rockpaperscissors.studio");
  const db = sb();
  const { data: same } = await db.from("hosts").select("id").ilike("email", em.replace(/[%_\\]/g, "\\$&"));
  if ((same || []).some((h) => h.id !== key)) return no("Someone on the team already has this email.");

  const row = { name: nm, role: str(role, 80) || null, email: em, color: COLORS.includes(color) ? color : "#B9AAFF", updated_by: me.email, updated_at: new Date().toISOString() };
  let old = null;
  if (key) {
    const { data } = await db.from("hosts").select("id, photo_url").eq("id", String(key)).maybeSingle();
    if (!data) return no("This person was removed. The page will refresh.");
    old = data;
  }
  if (photoUrl) {
    if (!UPLOADED("mentors").test(photoUrl)) return no("Upload the photo again.");
    row.photo_url = photoUrl;
  }
  const { data, error } = key
    ? await db.from("hosts").update(row).eq("id", old.id).select("*").single()
    : await db.from("hosts").insert({ ...row, created_by: me.email }).select("*").single();
  if (error) return oops("save host", error);
  if (photoUrl && old?.photo_url && old.photo_url !== photoUrl) await removeUpload(old.photo_url);
  return { ok: true, t: personOut(data) };
}

/* Off the team, but still on the workshops they taught (needs supabase/v3-admin.sql). */
async function archiveHost(key, when) {
  if (!(await admin())) return no("Sign in again.");
  const { error } = await sb().from("hosts").update({ archived_at: when }).eq("id", String(key || ""));
  if (error) {
    if (/archived_at/.test(error.message)) return no("Removing people needs one more database step: run supabase/v3-admin.sql in Supabase.");
    return oops("archive host", error);
  }
  return { ok: true };
}
export async function removeHost({ key } = {}) { return archiveHost(key, new Date().toISOString()); }
export async function restoreHost({ key } = {}) { return archiveHost(key, null); }

/* ---------- Who can open admin ---------- */

/* The list starts as ADMIN_EMAILS. The first change copies it into the table, so the change sticks. */
async function seedAdmins(db, me) {
  const { rows, fromTable } = await adminList();
  if (fromTable) return rows;
  const start = adminEmails().map((email) => ({ email, added_by: me.email }));
  const { error } = await db.from("admins").upsert(start, { onConflict: "email", ignoreDuplicates: true });
  if (error) throw new Error(error.message);
  return start;
}

export async function addAdmin({ email } = {}) {
  const me = await admin();
  if (!me) return no("Sign in again.");
  const em = str(email, 254).toLowerCase();
  if (!okMail(em)) return no("That isn’t a full email address.");
  const db = sb();
  try {
    await seedAdmins(db, me);
    const { error } = await db.from("admins").upsert({ email: em, added_by: me.email }, { onConflict: "email", ignoreDuplicates: true });
    if (error) throw new Error(error.message);
  } catch (e) {
    return oops("add admin", e);
  }
  return { ok: true };
}

export async function removeAdmin({ email } = {}) {
  const me = await admin();
  if (!me) return no("Sign in again.");
  const em = str(email, 254).toLowerCase();
  if (em === String(me.email).toLowerCase()) return no("You can’t remove yourself. Another admin can.");
  const db = sb();
  try {
    const rows = await seedAdmins(db, me);
    if (rows.length <= 1) return no("The last admin stays.");
    const { error } = await db.from("admins").delete().eq("email", em);
    if (error) throw new Error(error.message);
  } catch (e) {
    return oops("remove admin", e);
  }
  return { ok: true };
}

/* ---------- The WhatsApp group link ---------- */

export async function saveGroup({ link } = {}) {
  const me = await admin();
  if (!me) return no("Sign in again.");
  const v = str(link, 200);
  if (!/^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]{10,}$/.test(v)) return no("That isn’t a WhatsApp group invite link.");
  const { error } = await sb().from("site_settings").upsert({ key: "whatsapp_group", value: v, updated_by: me.email, updated_at: new Date().toISOString() }, { onConflict: "key" });
  if (error) return oops("save group", error);
  return { ok: true };
}

