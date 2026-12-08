"use client";

import { useEffect, useRef, useState } from "react";
import AppShell, { useToast } from "@/components/app/AppShell";
import { AR } from "@/components/site/bits";
import { signOut, endSession } from "@/components/site/signOut";
import { saveAccount, sendPasswordLink, deleteAccount } from "@/app/actions/account";

/* Your account (the design's app-account.html): profile, reminders, signing in,
   delete. One Save bar for the page says what isn't saved yet. */

const WHAT = ["Student", "Fresher", "Working professional"];
const PLACE = {
  Student: ["Which college are you at?", "Your college"],
  Fresher: ["Which college did you go to?", "Your college"],
  "Working professional": ["Where do you work?", "Your company"],
};
const NAMES = { profile: "Profile", reminders: "Reminders" };
const MAIL = <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="3" fill="none" /><path d="M4 7l8 6 8-6" fill="none" /></svg>;
const G = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.48 10.92v3.28h7.84c-.24 1.84-.85 3.19-1.79 4.13-1.15 1.15-2.93 2.4-6.05 2.4-4.83 0-8.6-3.89-8.6-8.72s3.77-8.72 8.6-8.72c2.6 0 4.51 1.03 5.91 2.35l2.31-2.31C18.75 1.44 16.13 0 12.48 0 5.87 0 .31 5.39.31 12s5.56 12 12.17 12c3.57 0 6.27-1.17 8.37-3.36 2.16-2.16 2.84-5.21 2.84-7.67 0-.76-.05-1.47-.17-2.05H12.48z" /></svg>;

const joinNames = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l[l.length - 1]);

export default function AccountPage(props) {
  const [gone, setGone] = useState(false);
  const [viewer, setViewer] = useState(props.viewer);
  return (
    <AppShell page="account" viewer={viewer} current="account" className={gone ? "ac-gone" : ""}>
      {gone ? <Deleted /> : <Account {...props} viewer={viewer} onSaved={setViewer} onGone={() => setGone(true)} />}
    </AppShell>
  );
}

function Deleted() {
  const h = useRef(null);
  useEffect(() => {
    document.title = "Your account is deleted · Cohorts";
    scrollTo(0, 0);
    h.current?.focus({ preventScroll: true });
  }, []);
  return (
    <section className="ac-done" aria-labelledby="gone-h">
      <h1 className="disp" id="gone-h" tabIndex={-1} ref={h}>Your account <span className="it">is deleted.</span></h1>
      <p>We’ve deleted your profile and everything that went with it. We won’t send you any more emails or WhatsApp messages.</p>
      <p>If you want to use Cohorts again, you can make a new account any time.</p>
      <div className="acts"><a className="btn b-ink" href="/">Go to the home page{AR}</a></div>
    </section>
  );
}

function Account({ viewer, joined, whatsapp, spots, onSaved, onGone }) {
  const say = useToast();
  const start = {
    profile: { name: viewer.name || "", what: WHAT.includes(viewer.occupation) ? viewer.occupation : "", place: viewer.organisation || "" },
    reminders: { ws: !!viewer.notify },
  };
  const [saved, setSaved] = useState(start);
  const [v, setV] = useState(start);
  const [bad, setBad] = useState({});
  const [barMsg, setBarMsg] = useState(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState({ sent: false, msg: "" });
  const [dlgOpen, setDlgOpen] = useState(false);
  const doneT = useRef(0);

  const changed = ["profile", "reminders"].filter((s) => JSON.stringify(v[s]) !== JSON.stringify(saved[s]));
  const dirty = changed.length > 0;
  const place = PLACE[v.profile.what] || ["Where do you study or work?", "Your college or company"];

  const set = (sec, k, val) => {
    setV((o) => ({ ...o, [sec]: { ...o[sec], [k]: val } }));
    if (bad[k]) setBad((b) => ({ ...b, [k]: "" }));
    setDone(false);
    setBarMsg(null);
  };

  // leaving with unsaved changes asks first
  useEffect(() => {
    const f = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } };
    addEventListener("beforeunload", f);
    return () => removeEventListener("beforeunload", f);
  }, [dirty]);

  const saveAll = async () => {
    if (!dirty) return say("You haven’t changed anything yet.");
    if (busy) return;
    const p = v.profile;
    const errs = {};
    if (changed.includes("profile")) {
      if (!p.name.trim()) errs.name = "Type your name.";
      else if (p.name.trim().length < 2) errs.name = "Type your full name.";
      if (!p.place.trim()) errs.place = p.what === "Working professional" ? "Type where you work." : "Type the name of your college.";
    }
    if (Object.keys(errs).length) return fail(errs);
    setBusy(true);
    const r = await saveAccount({ name: p.name, occupation: p.what, organisation: p.place, notify: v.reminders.ws });
    setBusy(false);
    if (!r.ok) {
      if (r.fields) return fail({ name: r.fields.name, place: r.fields.organisation });
      if (r.login) return location.assign("/login?next=%2Fme%2Faccount");
      return say(r.error);
    }
    const clean = { profile: { ...p, name: p.name.trim(), place: p.place.trim() }, reminders: v.reminders };
    setSaved(clean);
    setV(clean);
    setBad({});
    onSaved({ ...viewer, name: clean.profile.name, occupation: p.what, organisation: clean.profile.place, notify: v.reminders.ws });
    setDone(true);
    setBarMsg(<span>Your changes are saved</span>);
    clearTimeout(doneT.current);
    doneT.current = setTimeout(() => { setDone(false); setBarMsg(null); }, 2400);
  };

  const fail = (errs) => {
    setBad(errs);
    const first = errs.name ? "p-name" : "p-place";
    const el = document.getElementById(first);
    el?.focus({ preventScroll: true });
    document.getElementById(first + "-f")?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    const n = Object.values(errs).filter(Boolean).length;
    setBarMsg(<><i aria-hidden="true" /><span>Not saved. Check {n > 1 ? "the fields" : "the field"}<em> in Profile</em>.</span></>);
  };

  const undo = () => {
    if (document.getElementById("bar")?.contains(document.activeElement)) document.getElementById("main")?.focus({ preventScroll: true });
    setV(saved);
    setBad({});
    setBarMsg(null);
    say("Your changes are undone.");
  };

  useEffect(() => {
    const key = (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === "s" || e.key === "S") && !dlgOpen) { e.preventDefault(); saveAll(); }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  });

  const sendPw = async () => {
    const r = await sendPasswordLink();
    if (!r.ok) return setPw({ sent: pw.sent, msg: r.error });
    setPw({ sent: true, msg: `${pw.sent ? "We’ve sent another link to " : "We’ve sent a link to "}${viewer.email}. Open it to set ${viewer.via === "email" ? "a new password." : "your password."}` });
  };

  const fmtJoined = joined ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(joined)) : "";
  const shown = v.profile.name.trim() || viewer.name || "You";
  const field = (id, k, label, attrs) => (
    <div className={`ac-f${bad[k] ? " ac-bad" : ""}`} id={`${id}-f`}>
      <label htmlFor={id} id={`${id}-l`}>{label}</label>
      <input className="ac-in" id={id} value={v.profile[k]} onChange={(e) => set("profile", k, e.target.value)} aria-describedby={`${id}-m`} aria-invalid={bad[k] ? "true" : undefined} {...attrs} />
      <p className="ac-msg" id={`${id}-m`}>{bad[k] || ""}</p>
    </div>
  );

  return (
    <>
      <div className="rhead">
        <h1 className="disp">Your <span className="it">account.</span></h1>
        {fmtJoined && <p className="ac-since">Member since {fmtJoined}</p>}
      </div>
      <div className="ac-grid">
        <div className="ac-col">
          <section className="ac-card" id="profile" aria-labelledby="h-profile">
            <h2 id="h-profile">Profile</h2>
            <div className="ac-id">
              <i className="ac-av disp" aria-hidden="true">{shown.charAt(0).toUpperCase()}</i>
              <p><b className="disp">{shown}</b><span>{[v.profile.what, v.profile.place.trim()].filter(Boolean).join(" · ")}</span></p>
            </div>
            <form id="f-profile" noValidate onSubmit={(e) => { e.preventDefault(); saveAll(); }}>
              {field("p-name", "name", "Your name", { name: "name", type: "text", autoComplete: "name", maxLength: 80 })}
              <div className="ac-f">
                <label htmlFor="p-email">Email</label>
                <input className="ac-in" id="p-email" type="email" value={viewer.email} readOnly aria-describedby="p-email-h" />
                <p className="ac-help" id="p-email-h">{viewer.via === "email" ? "You sign in with this email and your password" : "Signed in with Google"}</p>
              </div>
              <fieldset className="ac-f">
                <legend className="ac-lb">What do you do?</legend>
                <div className="ac-seg">
                  {WHAT.map((w, i) => (
                    <label key={w}>
                      <input type="radio" name="what" id={`p-what-${i}`} value={w} checked={v.profile.what === w} onChange={() => set("profile", "what", w)} />
                      <span>{w}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {field("p-place", "place", place[0], { name: "place", type: "text", autoComplete: "organization", maxLength: 120, placeholder: place[1] })}
            </form>
          </section>
        </div>
        <div className="ac-col">
          <section className="ac-card" id="reminders" aria-labelledby="h-reminders">
            <h2 id="h-reminders">Reminders</h2>
            <div className="ac-sws">
              <div className="ac-sw">
                <div className="ac-row">
                  <i className="ac-ri" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M4 7.5l8 6 8-6" /></svg></i>
                  <label htmlFor="r-ws">Email me when a workshop is announced</label>
                  <span className="ac-tg"><input type="checkbox" role="switch" id="r-ws" checked={v.reminders.ws} onChange={(e) => set("reminders", "ws", e.target.checked)} aria-describedby="r-ws-h" /><i aria-hidden="true" /></span>
                </div>
                <p className="ac-help" id="r-ws-h">The <a href={whatsapp} target="_blank" rel="noopener">WhatsApp group</a> hears about each one first, about a week before it’s listed.</p>
              </div>
            </div>
          </section>
          <section className="ac-card" id="sign-in" aria-labelledby="h-signin">
            <h2 id="h-signin">Signing in</h2>
            {viewer.via === "email" ? (
              <>
                <div className="ac-acct"><i className="ac-g">{MAIL}</i><div><b>Email and password</b><span>{viewer.email}</span></div><em>Set</em></div>
                <p className="ac-p">To change your password, we’ll email you a link to set a new one.</p>
                <button className="ac-ghost" type="button" id="pw" onClick={sendPw}>{pw.sent ? "Send the link again" : "Change my password"}</button>
              </>
            ) : (
              <>
                <div className="ac-acct"><i className="ac-g">{G}</i><div><b>Google account</b><span>{viewer.email}</span></div><em>Connected</em></div>
                <p className="ac-p">If you also want to sign in with your email and a password, we’ll email you a link to set one.</p>
                <button className="ac-ghost" type="button" id="pw" onClick={sendPw}>{pw.sent ? "Send the link again" : "Set a password too"}</button>
              </>
            )}
            <p className="ac-conf" id="pw-m" aria-live="polite">{pw.msg}</p>
            <div className="ac-out">
              <p className="ac-p">Your account stays as it is when you sign out.</p>
              <button className="ac-ghost" type="button" id="out" onClick={() => signOut()}>Sign out</button>
            </div>
          </section>
          <section className="ac-card ac-soft" id="delete-account" aria-labelledby="h-del">
            <h2 id="h-del">Delete my account</h2>
            <p className="ac-p">This deletes your account and everything in it: your profile and your saved settings. You can’t undo it.</p>
            <button className="ac-ghost ac-del" type="button" id="del" onClick={() => setDlgOpen(true)}>Delete my account</button>
          </section>
        </div>
      </div>
      <div className={`ac-bar${dirty ? " on" : ""}${done ? " done" : ""}`} id="bar" role="region" aria-label="Save your changes">
        <p className="ac-bar-t" aria-live="polite">
          {barMsg || (dirty ? <><i aria-hidden="true" /><span>Not saved yet<em>: {joinNames(changed.map((s) => NAMES[s]))}</em></span></> : null)}
        </p>
        <button className="tl" type="button" id="bar-x" hidden={!dirty} onClick={undo}>Cancel</button>
        <button className="btn b-ink ac-save" type="button" id="bar-s" aria-disabled={!dirty || busy} onClick={saveAll}>Save changes</button>
      </div>
      <DeleteDialog open={dlgOpen} onClose={() => setDlgOpen(false)} viewer={viewer} whatsapp={!!viewer.whatsapp} spots={spots} onGone={onGone} />
    </>
  );
}

function DeleteDialog({ open, onClose, viewer, whatsapp, spots, onGone }) {
  const dlg = useRef(null);
  const inp = useRef(null);
  const [val, setVal] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const say = useToast();

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (open && !d.open) {
      setVal(""); setErr("");
      d.showModal();
      inp.current?.focus();
    } else if (!open && d.open) d.close();
  }, [open]);

  const items = ["Your profile: your name, email, what you do and where"];
  if (whatsapp) items.push("Your WhatsApp number");
  if (spots > 0) items.push(spots > 1 ? "Your saved spots" : "Your saved spot");
  items.push("Your reminder settings");

  const submit = async (e) => {
    e.preventDefault();
    const t = val.trim().toLowerCase();
    if (!t) { setErr("Type your email to confirm."); return inp.current?.focus(); }
    if (t !== viewer.email.toLowerCase()) { setErr("That isn’t the email on this account."); return inp.current?.focus(); }
    setBusy(true);
    const r = await deleteAccount({ email: t });
    setBusy(false);
    if (!r.ok) {
      if (r.field) { setErr(r.field); return inp.current?.focus(); }
      return say(r.error);
    }
    dlg.current?.close();
    onGone();
    endSession({ gone: true });
  };

  return (
    <dialog className="ac-dlg" id="dlg" aria-labelledby="dlg-h" ref={dlg}
      onClose={() => { onClose(); document.getElementById("del")?.focus(); }}
      onClick={(e) => { if (e.target === dlg.current) dlg.current.close(); }}>
      <form id="f-del" noValidate onSubmit={submit}>
        <h2 className="disp" id="dlg-h">Delete your <span className="it">account?</span></h2>
        <p className="ac-p">You can’t undo this. We’ll delete:</p>
        <ul className="ac-list">{items.map((t) => <li key={t}>{t}</li>)}</ul>
        <div className={`ac-f${err ? " ac-bad" : ""}`} id="d-email-f">
          <label htmlFor="d-email">Type your email to confirm</label>
          <p className="ac-help" id="d-email-h" style={{ margin: "0 0 10px" }}>It’s <b>{viewer.email}</b></p>
          <input className="ac-in" id="d-email" ref={inp} name="email" type="email" inputMode="email" autoComplete="off" autoCapitalize="none" spellCheck={false}
            value={val} onChange={(e) => { setVal(e.target.value); setErr(""); }} aria-describedby="d-email-h d-email-m" aria-invalid={err ? "true" : undefined} />
          <p className="ac-msg" id="d-email-m">{err}</p>
        </div>
        <div className="ac-acts">
          <button className="btn ac-red ac-save" type="submit" disabled={busy}>Delete my account</button>
          <button className="tl" type="button" id="keep" onClick={() => dlg.current?.close()}>Keep my account</button>
        </div>
      </form>
    </dialog>
  );
}
