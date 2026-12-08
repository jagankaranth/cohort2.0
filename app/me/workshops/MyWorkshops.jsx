"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import AppShell, { useToast } from "@/components/app/AppShell";
import { Cover, Head, NotifySwitch, WaLine } from "@/components/app/bits";
import { AR } from "@/components/site/bits";
import { downloadIcs } from "@/components/site/ics";
import { fmt, clock, shortDate, joinNames } from "@/lib/cohorts/format";
import { cleanPhone, checkPhone } from "@/lib/cohorts/phone";
import { saveSpot, cancelSpot } from "@/app/actions/spots";

/* Workshops, signed in (the design's app-workshops.html, overview).
   Coming up: the next workshop and your spot. Past workshops: every recording,
   with a filter for the ones you joined live. */

export default function MyWorkshops({ viewer, coming, past, whatsapp, loadError }) {
  return (
    <AppShell page="myws" viewer={viewer} current="workshops">
      <div className="rhead"><h1 className="disp" tabIndex={-1}>Live <span className="it">workshops.</span></h1></div>
      <section className="card ws-lil ws-cu" aria-labelledby="h-up" id="coming">
        <span id="upcoming" aria-hidden="true" />
        <h2 className="k" id="h-up">Coming up</h2>
        <div id="coming-body">
          {loadError ? (
            <p className="ws-p">We couldn’t load the workshops just now. Refresh the page to try again.</p>
          ) : coming.length ? (
            coming.map((w) => <ComingOne key={w.slug} w={w} viewer={viewer} />)
          ) : (
            <Nothing viewer={viewer} whatsapp={whatsapp} />
          )}
        </div>
      </section>
      {!loadError && <Past past={past} />}
    </AppShell>
  );
}

function Ghost() {
  return (
    <span className="kc ws-gh" aria-hidden="true">
      <span className="th">
        <span className="kmeta"><span className="kbadge"><i />Next workshop</span><span className="kdt">Date to be announced</span></span>
        <span className="kti"><b>Coming<br />soon.</b><em>One topic. Live.</em></span>
        <span className="ws-ghf"><span>Live on Google Meet</span><span>Ask questions while it’s on</span><span>Recording and kit after</span></span>
        <span className="ws-cur"><span className="ws-val" /><span className="ws-cl" /><span className="ws-cr" /><span className="ws-tag">Who’s teaching?<br />You’ll see soon.</span></span>
      </span>
    </span>
  );
}

function Nothing({ viewer, whatsapp }) {
  return (
    <div className="ws-cuw">
      <div className="ws-cut">
        <h3>Nothing scheduled <span className="it">yet.</span></h3>
        <p className="ws-p">When we schedule the next one, it shows up here and you can save your spot.</p>
        <NotifySwitch initial={viewer.notify} email={viewer.email} id="notify" />
        <div className="ws-wa"><WaLine whatsapp={whatsapp} /></div>
      </div>
      <Ghost />
    </div>
  );
}

function ComingOne({ w: initial, viewer }) {
  const say = useToast();
  const [w, setW] = useState(initial);
  const [mode, setMode] = useState("idle"); // idle | asking | confirming
  const [typed, setTyped] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const focusNext = useRef("");
  const box = useRef(null);

  useEffect(() => {
    const id = focusNext.current;
    focusNext.current = "";
    if (id) box.current?.querySelector(`#${id}`)?.focus();
  });

  const go = (m, focus) => { focusNext.current = focus; setMode(m); };
  useEffect(() => {
    if (mode !== "confirming") return;
    const key = (e) => { if (e.key === "Escape") go("idle", "cxl"); };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [mode]);

  const saved = !!w.spot?.saved;
  const wa = w.spot?.whatsapp || viewer.whatsapp || "";
  const when = `${fmt(w.start, { weekday: "long" })}, ${fmt(w.start, { day: "numeric", month: "long" })}`;
  const by = joinNames(w.hosts.map((h) => h.name));

  if (w.state === "cancelled") {
    const had = !!w.spot;
    return (
      <div className="ws-cuw">
        <div className="ws-cut">
          <h3><Head w={w} /></h3>
          <p className="ws-when"><span>It was planned for {when}.</span></p>
          <p className="ws-ok ws-cxn"><i aria-hidden="true" /><span><b>We’ve cancelled this workshop.</b>{" "}
            {had ? `Your spot is cancelled too, so there’s nothing you need to do. We’ve emailed you at ${viewer.email}.` : "You didn’t have a spot, so there’s nothing you need to do."}</span></p>
          <NotifySwitch initial={viewer.notify} email={viewer.email} id="notify" />
        </div>
        <Cover w={w} label="Cancelled" />
      </div>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    const v = cleanPhone(box.current.querySelector("#wswa").value).trim();
    setTyped(v);
    const bad = checkPhone(v);
    if (bad) { setErr(bad); focusNext.current = "wswa"; return; }
    setBusy(true);
    const r = await saveSpot({ slug: w.slug, whatsapp: v });
    setBusy(false);
    if (!r.ok) {
      if (r.field) { setErr(r.field); focusNext.current = "wswa"; return; }
      if (r.login) return location.assign(`/login?next=${encodeURIComponent("/me/workshops#coming")}`);
      return say(r.error);
    }
    const was = saved;
    setW({ ...w, spot: r.spot, left: r.left, taken: r.taken });
    setErr(""); setTyped(null);
    go("idle", "ics");
    say(was ? "Your WhatsApp number is saved." : `Your spot is saved for ${fmt(w.start, { day: "numeric", month: "short" })}.`);
  };

  const cancel = async () => {
    setBusy(true);
    const r = await cancelSpot({ slug: w.slug });
    setBusy(false);
    if (!r.ok) return say(r.error);
    setW({ ...w, spot: r.spot || null, left: r.left ?? w.left, taken: r.taken ?? w.taken });
    go("idle", "reg");
    say("Your spot is cancelled.");
  };

  const savedLine = (
    <p className="ws-ok"><i aria-hidden="true" /><span><b>Your spot is saved.</b> We send the Google Meet link the day before, by email and on WhatsApp
      {wa ? <> to <span className="ws-nw">{wa}</span></> : null}. It also appears here on the day.</span></p>
  );

  let act;
  if (mode === "asking") {
    act = (
      <>
        <p className="ws-p">We send the reminder and the Google Meet link to your email, {viewer.email}, and on WhatsApp.</p>
        <form className="ws-wf" id="wsf" noValidate onSubmit={submit}>
          <div className={`ws-fld${err ? " ws-bad" : ""}`}>
            <label htmlFor="wswa">WhatsApp number</label>
            <input className="ws-in" id="wswa" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="+91 98765 43210"
              value={typed !== null ? typed : wa || "+91 "} onChange={(e) => setTyped(cleanPhone(e.target.value))}
              aria-describedby="wswah wswam" aria-invalid={err ? "true" : undefined} />
            <p className="ws-help" id="wswah">With the country code.</p>
            <p className="ws-msg" id="wswam">{err}</p>
          </div>
          <div className="acts">
            <button className="btn b-ink" type="submit" id="wsok" disabled={busy}>Save my spot{AR}</button>
            <button className="tl" type="button" id="wsno" onClick={() => { setErr(""); setTyped(null); go("idle", saved ? "chg" : "reg"); }}>Not now</button>
          </div>
        </form>
      </>
    );
  } else if (w.state === "live") {
    act = saved && w.meet ? (
      <>
        <p className="ws-ok"><i aria-hidden="true" /><span><b>It’s on now.</b> Join on Google Meet. You can ask questions while we teach.</span></p>
        <div className="acts"><a className="btn b-ink" href={w.meet} target="_blank" rel="noopener">Join on Google Meet{AR}</a></div>
      </>
    ) : (
      <p className="ws-p">It’s on now. Sign-ups are closed, and the recording goes up here afterwards.</p>
    );
  } else if (!saved && w.left <= 0) {
    act = <p className="ws-p">Every spot is taken. The recording and the kit go up here afterwards.</p>;
  } else if (!saved) {
    act = (
      <>
        <p className="ws-p">You watch it live on Google Meet and can ask questions while it’s on. The kit stays here afterwards.</p>
        <div className="acts"><button className="btn b-ink" type="button" id="reg" onClick={() => go("asking", "wswa")}>Save your spot{AR}</button></div>
      </>
    );
  } else if (mode === "confirming") {
    act = (
      <>
        {savedLine}
        <div className="ws-cf" role="group" aria-labelledby="cfq">
          <p id="cfq">Cancel your spot for this workshop?</p>
          <div className="acts">
            <button className="btn b-ink" type="button" id="cfy" disabled={busy} onClick={cancel}>Yes, cancel my spot{AR}</button>
            <button className="tl" type="button" onClick={() => go("idle", "cxl")}>Keep my spot</button>
          </div>
        </div>
      </>
    );
  } else {
    act = (
      <>
        {savedLine}
        {w.meet && (
          <p className="ws-p"><b>Today’s link:</b> <a href={w.meet} target="_blank" rel="noopener">{w.meet.replace(/^https?:\/\//, "")}</a>{w.dial && <> · Dial in {w.dial}</>}</p>
        )}
        <div className="acts">
          {w.meet && <a className="btn b-ink" href={w.meet} target="_blank" rel="noopener">Join on Google Meet{AR}</a>}
          <button className={w.meet ? "tl" : "btn b-ink"} type="button" id="ics" onClick={() => { downloadIcs(w); say("Calendar file downloaded."); }}>Add to calendar{!w.meet && AR}</button>
          <button className="tl" type="button" id="chg" onClick={() => go("asking", "wswa")}>Change WhatsApp number</button>
          <button className="tl" type="button" id="cxl" onClick={() => go("confirming", "cfy")}>Cancel my spot</button>
        </div>
      </>
    );
  }

  return (
    <div className="ws-cuw" ref={box}>
      <div className="ws-cut">
        <h3><Head w={w} /></h3>
        <p className="ws-when">
          <time dateTime={w.start}>{when}, <span className="ws-nw">{clock(w.start)} IST</span></time>
          <span>Live on Google Meet · Taught by {by}</span>
        </p>
        {act}
      </div>
      <Cover w={w} label={saved ? "Your spot is saved" : "Save your spot below"} />
    </div>
  );
}

function Past({ past }) {
  const [filter, setFilter] = useState("all");
  const [shown, setShown] = useState(6);
  const cards = useRef(null);
  const mine = past.filter((w) => w.joined);
  const list = filter === "mine" ? mine : past;
  const lim = Math.min(shown, list.length);

  const more = () => {
    const n0 = shown;
    setShown(999);
    requestAnimationFrame(() => cards.current?.querySelectorAll(".ws-pc")[n0]?.focus());
  };

  return (
    <section className="ws-past" id="past" aria-labelledby="h-past">
      <div className="ws-ph">
        <h2 className="disp ws-pt" id="h-past">Past <span className="it">workshops.</span></h2>
        {mine.length > 0 && (
          <div className="ws-flt" role="group" aria-label="Show">
            <button type="button" aria-pressed={filter === "all"} onClick={() => { setFilter("all"); setShown(6); }}>All<span>{past.length}</span></button>
            <button type="button" aria-pressed={filter === "mine"} onClick={() => { setFilter("mine"); setShown(6); }}>You joined live<span>{mine.length}</span></button>
          </div>
        )}
      </div>
      <p className="ws-ps">We record every workshop. Each one has its recording, what we covered, and its kit.</p>
      {past.length === 0 ? (
        <p className="ws-p">The first recording goes up here after our first workshop.</p>
      ) : (
        <div className="ws-cards" ref={cards}>
          {list.slice(0, lim).map((w) => (
            <Link key={w.slug} className="card ws-pc" href={`/me/workshops/${w.slug}`}
              aria-label={`${w.title}, ${shortDate(w.start)}${w.joined ? ", you joined live" : ""}`}>
              <Cover w={w} label="View workshop" />
              <span className="ws-pm">
                <span className="ws-pd"><time dateTime={w.start}>{shortDate(w.start)}</time>{w.joined && <span className="ws-jn">You joined live</span>}</span>
                <span className="ws-pb">Taught by <b>{joinNames(w.hosts.map((h) => h.short))}</b></span>
              </span>
            </Link>
          ))}
        </div>
      )}
      {lim < list.length && <button type="button" className="ws-more" onClick={more}>Show all {list.length} workshops</button>}
    </section>
  );
}

