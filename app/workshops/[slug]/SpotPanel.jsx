"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { AR } from "@/components/site/bits";
import { fmt, clock } from "@/lib/cohorts/format";
import { cleanPhone, checkPhone } from "@/lib/cohorts/phone";
import { saveSpot, cancelSpot } from "@/app/actions/spots";
import { downloadIcs } from "@/components/site/ics";

/* The spot panel on an upcoming workshop's page (#seat), and the bottom bar on phones.
   States: out (signed out) · form (signed in, no spot) · in (saved) · day (saved, it's on today)
           · full · gone (just cancelled) · cx (the team cancelled it) · ended (over, no recording yet)
   The form asks only for the WhatsApp number: the name and email come from the account. */
export default function SpotPanel({ w, viewer, whatsapp, state: fixed, onChange }) {
  const saved0 = !!w.spot?.saved;
  const initial = fixed || (saved0 ? "in" : w.left <= 0 ? "full" : viewer ? "form" : "out");
  const [st, setSt] = useState(initial);
  const [spot, setSpot] = useState(w.spot);
  const [left, setLeft] = useState(w.left);
  const [typed, setTyped] = useState(null);
  const [err, setErr] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  const box = useRef(null);
  const focusNext = useRef(null);

  const mine = !!spot?.saved;
  const wa = spot?.whatsapp || viewer?.whatsapp || "";
  const day = mine && (w.state === "live" || fmt(w.start, { dateStyle: "short" }) === fmt(new Date().toISOString(), { dateStyle: "short" }));
  const tm = clock(w.start);
  const wd = fmt(w.start, { weekday: "long" });
  const dm = fmt(w.start, { day: "numeric", month: "short" });
  const dml = fmt(w.start, { day: "numeric", month: "long" });
  const login = "/login?next=" + encodeURIComponent(`/workshops/${w.slug}#seat`);

  useEffect(() => {
    if (focusNext.current) {
      box.current?.querySelector(focusNext.current)?.focus({ preventScroll: true });
      focusNext.current = null;
    }
  });

  const say = (m) => { setMsg(""); setTimeout(() => setMsg(m), 30); };
  const apply = (r) => { setSpot(r.spot); setLeft(r.left); onChange?.(r); };

  const submit = (e) => {
    e.preventDefault();
    const v = cleanPhone(e.currentTarget.wa.value).trim();
    const was = mine;
    setTyped(v);
    const bad = checkPhone(v);
    if (bad) { setErr(bad); focusNext.current = "#uwwa"; return; }
    start(async () => {
      const r = await saveSpot({ slug: w.slug, whatsapp: v });
      if (!r.ok) {
        if (r.field) { setErr(r.field); focusNext.current = "#uwwa"; return; }
        if (r.login) { location.href = login; return; }
        if (r.full) { setLeft(0); setSt("full"); focusNext.current = "h2"; say(r.error); return; }
        setErr(r.error || "Something went wrong. Try again?");
        return;
      }
      apply(r);
      setErr(""); setTyped(null); setConfirming(false); setSt("in");
      focusNext.current = "h2";
      say(was ? "Your WhatsApp number is saved." : `Your spot is saved for ${dm}.`);
    });
  };

  const act = (a) => {
    if (a === "ask") { setSt("form"); setErr(""); setTyped(null); focusNext.current = "#uwwa"; }
    else if (a === "back") { setSt("in"); setErr(""); setTyped(null); focusNext.current = "#uwchg"; }
    else if (a === "again") {
      start(async () => {
        const r = await saveSpot({ slug: w.slug, whatsapp: wa });
        if (!r.ok) { if (r.full) { setLeft(0); setSt("full"); } else { setSt("form"); setErr(r.field || r.error || ""); } return; }
        apply(r); setSt("in"); focusNext.current = "h2"; say(`Your spot is saved for ${dm}.`);
      });
    }
    else if (a === "ics") { downloadIcs(w); say("Calendar file downloaded."); }
    else if (a === "cancel") { setConfirming(true); focusNext.current = "#uwcfy"; }
    else if (a === "cancel-no") { setConfirming(false); focusNext.current = "#uwcxl"; }
    else if (a === "cancel-yes") {
      start(async () => {
        const r = await cancelSpot({ slug: w.slug });
        if (!r.ok) { say(r.error); return; }
        apply(r); setConfirming(false); setSt("gone"); focusNext.current = ".uw-w"; say("Your spot is cancelled.");
      });
    }
  };

  const date = (
    <div className="uw-dt"><b>{dm}</b><span>{wd}<br />{tm} IST</span></div>
  );
  const spots = w.cap ? (
    <div className="uw-left">
      <span className="uw-bar" aria-hidden="true"><i style={{ width: `${Math.round(((w.cap - left) / w.cap) * 100)}%` }} /></span>
      <p><b>{left} of {w.cap}</b> spots left</p>
    </div>
  ) : null;
  const WHERE = <p className="uw-where">Live on Google Meet. Ask us anything while we teach.</p>;
  const JOIN = (note) => (
    <div className="acts">
      <a className="btn b-ink" href={whatsapp} target="_blank" rel="noopener">Join the community{AR}</a>
      <p className="note">{note}</p>
    </div>
  );

  let body;
  if (st === "cx") {
    body = (
      <>
        <p className="mono">Workshop cancelled</p>
        <h2 tabIndex={-1}>We’ve cancelled <span className="it">this one.</span></h2>
        <p>
          It won’t happen on {wd}, {dml}.{" "}
          {mine || spot ? <>Your spot is cancelled too, so there’s nothing you need to do. We’ve emailed you at <b>{viewer?.email}</b>.</> : "Everyone who had a spot has had an email from us."}
        </p>
        {JOIN("The group hears about the next workshop first.")}
      </>
    );
  } else if (st === "ended") {
    body = (
      <>
        <p className="mono">Workshop ended</p>
        <h2 tabIndex={-1}>Recording on its <span className="it">way.</span></h2>
        <p>This workshop has ended. The recording goes up on this page soon, and you’ll need to log in to watch it.</p>
        {JOIN("The group hears about the next workshop first.")}
      </>
    );
  } else if (st === "full" && !mine) {
    body = (
      <>
        {date}
        <h2 tabIndex={-1}>No spots <span className="it">left.</span></h2>
        <p>We can’t add anyone else to this one. It’s recorded, so you can log in and watch it afterwards.</p>
        {JOIN("The group hears about the next workshop first, so you can save a spot early.")}
      </>
    );
  } else if (st === "in" || (st === "full" && mine)) {
    body = (
      <>
        <p className="uw-ok"><i aria-hidden="true" />Your spot is saved</p>
        {day ? (
          <>
            <h2 tabIndex={-1}>It’s on <span className="it">today.</span></h2>
            <p className="uw-w">Starts at {tm} IST, on Google Meet</p>
            <p>Join from here when it starts. The same link is in your email and on WhatsApp.</p>
            <div className="acts">
              <a className="btn b-ink" href={w.meet || "/me/workshops"} target="_blank" rel="noopener" id="uwgo">Join on Google Meet{AR}</a>
            </div>
          </>
        ) : (
          <>
            <h2 tabIndex={-1}>See you on <span className="it">{dm}.</span></h2>
            <p className="uw-w">{wd}, {dml}, {tm} IST</p>
            <p>
              We send the Google Meet link the day before, by email to <b>{viewer?.email}</b> and on WhatsApp to <b className="uw-nw">{wa || "your number"}</b>. It’s also on your <Link className="tlink" href="/me/workshops">Workshops</Link> page.
            </p>
            <div className="acts"><button className="btn b-ink" type="button" id="uwics" onClick={() => act("ics")}>Add to calendar{AR}</button></div>
          </>
        )}
        {confirming ? (
          <div className="uw-cf" role="group" aria-labelledby="uwcfq">
            <p id="uwcfq">Cancel your spot for this workshop?</p>
            <div className="acts">
              <button className="btn b-ink" type="button" id="uwcfy" disabled={pending} onClick={() => act("cancel-yes")}>Yes, cancel my spot{AR}</button>
              <button className="uw-tl" type="button" onClick={() => act("cancel-no")}>Keep my spot</button>
            </div>
          </div>
        ) : (
          <div className="uw-row">
            {!day && <button className="uw-tl" type="button" id="uwchg" onClick={() => act("ask")}>Change WhatsApp number</button>}
            <button className="uw-tl" type="button" id="uwcxl" onClick={() => act("cancel")}>Cancel my spot</button>
          </div>
        )}
      </>
    );
  } else if (st === "form") {
    const chg = mine;
    const v = typed !== null ? typed : wa || "+91 ";
    body = (
      <>
        {date}
        {!chg && WHERE}
        <div className="uw-who-s"><b>{viewer?.name}</b>{viewer?.email}</div>
        <form id="uwf" noValidate onSubmit={submit}>
          <div className={`uw-fld${err ? " uw-bad" : ""}`}>
            <label htmlFor="uwwa">WhatsApp number</label>
            <input
              className="uw-in" id="uwwa" name="wa" type="tel" inputMode="tel" autoComplete="tel" maxLength={20}
              placeholder="+91 98765 43210" value={v} aria-describedby="uwwah uwwam" aria-invalid={err ? "true" : undefined}
              onChange={(e) => setTyped(cleanPhone(e.target.value))}
            />
            <p className="uw-help" id="uwwah">With the country code. We send the reminder and the Google Meet link here.</p>
            <p className="uw-msg" id="uwwam">{err}</p>
          </div>
          <div className="acts">
            <button className="btn b-ink" type="submit" id="uwok" disabled={pending}>{chg ? "Save the number" : "Save your spot"}{AR}</button>
            {chg && <button className="uw-tl" type="button" onClick={() => act("back")}>Not now</button>}
          </div>
        </form>
        {!chg && spots}
      </>
    );
  } else {
    const gone = st === "gone";
    body = (
      <>
        {date}
        {gone ? (
          <>
            <p className="uw-w" tabIndex={-1}>Your spot is cancelled.</p>
            <p>You can save it again any time before the workshop, if spots are left.</p>
          </>
        ) : WHERE}
        <div className="acts">
          {gone ? (
            <button className="btn b-ink" type="button" id="uwget" disabled={pending} onClick={() => act(wa ? "again" : "ask")}>Save my spot again{AR}</button>
          ) : (
            <Link className="btn b-ink" href={login} id="uwget">Save your spot{AR}</Link>
          )}
        </div>
        {spots}
        {!gone && <p className="note uw-acct">Log in or sign up first, then save your spot.</p>}
      </>
    );
  }

  return (
    <>
      <aside className="uw-p" id="seat" aria-label="Your spot">
        <div className="uw-s" ref={box}>{body}</div>
        <p className="uw-say" role="status" aria-live="polite">{msg}</p>
      </aside>
      <BottomBar show={st === "out" || st === "form" || st === "gone"} signed={!!viewer} login={login} label={`${fmt(w.start, { weekday: "short" })} ${dm}`} tm={tm} />
    </>
  );
}

/* Phones and tablets: once the spot panel has scrolled away, a bar keeps "Save your spot" in reach. */
function BottomBar({ show, signed, login, label, tm }) {
  const [pv, setPv] = useState(true);
  const [fv, setFv] = useState(false);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const seat = document.getElementById("seat"), ft = document.getElementById("ft");
    const a = new IntersectionObserver((es) => setPv(es[0].isIntersecting));
    const b = new IntersectionObserver((es) => setFv(es[0].isIntersecting));
    if (seat) a.observe(seat);
    if (ft) b.observe(ft);
    return () => { a.disconnect(); b.disconnect(); };
  }, []);
  const go = (e) => {
    if (!signed) return;
    e.preventDefault();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("seat")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    setTimeout(() => document.querySelector("#uwwa, #uwget")?.focus({ preventScroll: true }), reduce ? 0 : 450);
  };
  return (
    <div className={`uw-mb${show && !pv && !fv ? " on" : ""}`} aria-hidden="true">
      <span><b>{label}</b>{tm} IST</span>
      <a className="btn b-ink" tabIndex={-1} href={signed ? "#seat" : login} onClick={go}>Save your spot{AR}</a>
    </div>
  );
}
