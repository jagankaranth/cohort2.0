import "server-only";
import { sendEmail, openMailer } from "@/lib/mail";
import { abs, esc } from "@/lib/emails/layout";
import { firstName, longDate, clock, dayMonth } from "./format";

/* Every email the new site sends, in the Cohorts brand (sand, ink, mint).
   Tables and inline styles, so Gmail and Outlook keep the layout.
   None of these throw: a saved spot stays saved even if its email fails. */

const INK = "#1E1A2E", SAND = "#F6EBDA", CREAM = "#FFF7EC", MUTED = "#6A6577", MINT = "#2BD99F";
const FONT = "Figtree,Helvetica,Arial,sans-serif";
const DISP = "'Bricolage Grotesque',Impact,Helvetica,Arial,sans-serif";

const P = (html) => `<p style="margin:0 0 16px;font-family:${FONT};font-size:16px;line-height:1.55;color:${INK}">${html}</p>`;
const H = (text) => `<h1 style="margin:0 0 18px;font-family:${DISP};font-size:34px;line-height:.95;font-weight:800;text-transform:uppercase;letter-spacing:-.01em;color:${INK}">${text}</h1>`;
const BTN = (href, label) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 22px"><tr><td style="border-radius:999px;background:${INK}"><a href="${esc(href)}" style="display:inline-block;padding:15px 26px;font-family:${FONT};font-size:16px;font-weight:700;color:${CREAM};text-decoration:none;border-radius:999px">${esc(label)} &rarr;</a></td></tr></table>`;
const ROW = (k, v) =>
  `<tr><td style="padding:10px 0;border-top:1px solid rgba(30,26,46,.12);font-family:${FONT};font-size:13px;color:${MUTED};width:110px;vertical-align:top">${esc(k)}</td><td style="padding:10px 0;border-top:1px solid rgba(30,26,46,.12);font-family:${FONT};font-size:15px;font-weight:600;color:${INK}">${v}</td></tr>`;

function frame({ preview, cover, body }) {
  return `<!doctype html><html><body style="margin:0;padding:0;background:${SAND}">
<div style="display:none;max-height:0;overflow:hidden">${esc(preview || "")}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${SAND}"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
<tr><td style="padding:0 6px 18px;font-family:${DISP};font-size:26px;font-weight:800;color:${INK}"><span style="display:inline-block;width:22px;height:17px;border-radius:7px;background:${MINT};vertical-align:-1px;margin-right:6px"></span>cohorts</td></tr>
<tr><td style="background:${CREAM};border-radius:28px;overflow:hidden">
${cover ? `<img src="${esc(abs(cover))}" width="560" alt="" style="display:block;width:100%;height:auto;border-radius:28px 28px 0 0">` : ""}
<div style="padding:32px 30px 14px">${body}</div></td></tr>
<tr><td style="padding:18px 8px;font-family:${FONT};font-size:12px;line-height:1.5;color:${MUTED}">Cohorts is run by the designers at rockpaperscissors. Questions? Reply to this email or write to cohorts@rockpaperscissors.studio.</td></tr>
</table></td></tr></table></body></html>`;
}

const site = (p) => abs(p);
const plainTitle = (w) => String(w.title || "").replace(/\.$/, "");

function when(w) {
  return `${esc(longDate(w.start || w.date_time))}<br><span style="font-weight:400;color:${MUTED}">${esc(clock(w.start || w.date_time))} IST · live on Google Meet</span>`;
}

/* "Your spot is saved" */
export function spotSavedEmail({ name, w }) {
  const subject = `Your spot is saved: ${plainTitle(w)}`;
  const body =
    H(`See you on ${esc(dayMonth(w.start))}.`) +
    P(`Hi ${esc(firstName(name) || "there")}, your spot for <b>${esc(plainTitle(w))}</b> is saved.`) +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px">${ROW("When", when(w))}${ROW("Who", esc(w.hosts.map((h) => h.name).join(", ")))}</table>` +
    P("We send the Google Meet link the day before, by email and on WhatsApp.") +
    BTN(site(`/me/workshops/${w.slug}`), "Open your Workshops page") +
    P(`<span style="font-size:14px;color:${MUTED}">Can’t make it after all? Cancel your spot on your Workshops page, so someone else can have it.</span>`);
  const text = `Your spot for ${plainTitle(w)} is saved.\n${longDate(w.start)}, ${clock(w.start)} IST, live on Google Meet.\nWe send the Google Meet link the day before, by email and on WhatsApp.\nYour Workshops page: ${site(`/me/workshops/${w.slug}`)}`;
  return { subject, html: frame({ preview: "We send the Google Meet link the day before.", cover: w.cover, body }), text };
}

/* The day before: the Meet link */
export function reminderEmail({ name, w, meet }) {
  const subject = `Tomorrow: ${plainTitle(w)}`;
  const body =
    H(`It’s on <span style="font-family:Georgia,serif;font-style:italic;text-transform:none;font-weight:400">tomorrow.</span>`) +
    P(`Hi ${esc(firstName(name) || "there")}, here’s your link for <b>${esc(plainTitle(w))}</b>.`) +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px">${ROW("When", when(w))}${ROW("Link", `<a href="${esc(meet)}" style="color:${INK}">${esc(meet.replace(/^https?:\/\//, ""))}</a>`)}</table>` +
    BTN(meet, "Join on Google Meet") +
    P(`<span style="font-size:14px;color:${MUTED}">Ask in the chat while we teach. We record it, so it’s on your Workshops page afterwards.</span>`);
  const text = `${plainTitle(w)} is tomorrow, ${longDate(w.start)}, ${clock(w.start)} IST.\nJoin on Google Meet: ${meet}`;
  return { subject, html: frame({ preview: `Your Google Meet link for ${dayMonth(w.start)}.`, cover: w.cover, body }), text };
}

/* Publishing: a new workshop, to members who asked */
export function announceEmail({ name, w }) {
  const subject = `New workshop: ${plainTitle(w)}`;
  const body =
    H(esc(plainTitle(w)) + ".") +
    P(`Hi ${esc(firstName(name) || "there")}, you asked us to tell you when a workshop is announced. Here’s the next one.`) +
    P(esc(w.about || "")) +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px">${ROW("When", when(w))}</table>` +
    BTN(site(`/workshops/${w.slug}#seat`), "Save your spot") +
    P(`<span style="font-size:14px;color:${MUTED}">Don’t want these? Turn off “Email me when a workshop is announced” on your account page.</span>`);
  const text = `New workshop: ${plainTitle(w)}\n${longDate(w.start)}, ${clock(w.start)} IST.\nSave your spot: ${site(`/workshops/${w.slug}`)}`;
  return { subject, html: frame({ preview: `${dayMonth(w.start)}, live on Google Meet.`, cover: w.cover, body }), text };
}

/* The team cancelled a workshop */
export function cancelledEmail({ name, w }) {
  const subject = `Cancelled: ${plainTitle(w)}`;
  const body =
    H("We’ve cancelled this one.") +
    P(`Hi ${esc(firstName(name) || "there")}, <b>${esc(plainTitle(w))}</b> won’t happen on ${esc(dayMonth(w.start))}. We’re sorry.`) +
    P("Your spot is cancelled too, so there’s nothing you need to do. We’ll tell you about the next workshop in the WhatsApp group and on the site.") +
    BTN(site("/workshops"), "See the workshops");
  const text = `${plainTitle(w)} on ${dayMonth(w.start)} is cancelled. Your spot is cancelled too; there's nothing you need to do.`;
  return { subject, html: frame({ preview: "Your spot is cancelled too. Nothing to do.", body }), text };
}

/* Email everyone (admin). Plain text written by an admin; {name} is the first name. */
export function broadcastEmail({ name, w, subject, message }) {
  const personal = String(message || "").replace(/\{name\}/g, firstName(name) || "there");
  const body = personal
    .split(/\n{2,}/)
    .map((para) => P(esc(para).replace(/\n/g, "<br>")))
    .join("") + BTN(site(`/me/workshops/${w.slug}`), "Open the workshop");
  return { subject, html: frame({ preview: personal.slice(0, 90), body }), text: personal };
}

export async function send(to, mail, idempotencyKey) {
  if (!to) return { ok: false, skipped: true };
  return sendEmail({ to, ...mail, idempotencyKey });
}

/* One copy per person, so nobody sees anyone else's address. Returns how many went. */
export async function sendToMany(people, build, keyPrefix) {
  const mailer = await openMailer();
  if (!mailer.ok) return { sent: 0, failed: people.length, error: mailer.error };
  let sent = 0, failed = 0;
  try {
    for (const p of people) {
      if (!p.email) continue;
      const res = await mailer.send({ to: p.email, ...build(p), idempotencyKey: keyPrefix ? `${keyPrefix}-${p.email}` : undefined });
      if (res.ok) sent++;
      else if (!res.skipped) failed++;
    }
  } finally {
    mailer.close();
  }
  return { sent, failed };
}
