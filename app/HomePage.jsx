"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import TopBar from "@/components/site/TopBar";
import Footer from "@/components/site/Footer";
import { AR, PastCard } from "@/components/site/bits";
import { TOP, REST } from "@/components/home/markup";
import { startHome } from "@/components/home/engine";
import { fmt, clock, joinNames } from "@/lib/cohorts/format";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/* index.html. The TV story, How do I join, Coming soon, What people said, Good questions
   and the goodbye TV are the design's own markup, animated by components/home/engine.js.
   Up next and Past workshops come from the workshops in the database. */
export default function HomePage({ viewer, whatsapp, next, past, said }) {
  const root = useRef(null);
  const ws = viewer ? "/me/workshops" : "/workshops";

  /* The two buttons under the headline, under How do I join, and on the goodbye TV.
     Always "See the workshops", whatever is scheduled (the design switched to "Join the
     next workshop" when one was; we decided against that). Up next links the workshop itself. */
  const ctas =
    `<a class="btn b-ink" href="${esc(whatsapp)}" target="_blank" rel="noopener">Join the community${AR_HTML}</a>` +
    `<a class="btn b-line" href="${ws}">See the workshops</a>`;
  const fill = (s) => s.split("%%WA%%").join(esc(whatsapp)).split("%%CTAS%%").join(ctas);

  /* Started a tick later, so React's development mode (which mounts, unmounts and mounts
     again at once) cancels the first start instead of starting the engine twice: GSAP keeps
     state on the elements between runs and the second run drew some of them wrong. */
  useEffect(() => {
    let stop = null;
    const id = setTimeout(() => { stop = startHome(root.current, { whatsapp, said }); }, 0);
    return () => { clearTimeout(id); stop?.(); };
  }, [whatsapp, said]);

  return (
    <div className="pg-home mn hn" ref={root}>
      <div className="grain" aria-hidden="true" />
      <TopBar viewer={viewer} whatsapp={whatsapp} logoHref="#top" logoLabel="Cohorts, back to the top" />
      <div style={{ display: "contents" }} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: fill(TOP) }} />
      <UpNext next={next} whatsapp={whatsapp} hasPast={past.length > 0} />
      {past.length > 0 && (
        <section className="sec s-past" id="past" aria-labelledby="past-h">
          <div className="hd">
            <div className="hl">
              <h2 className="disp rv2" id="past-h">Past <span className="it">workshops.</span></h2>
              <p className="sub rv2" style={{ "--d": 0.1 }}>Missed one? {viewer ? "Watch the recording whenever you like." : "Log in and watch the recording whenever you like."}</p>
            </div>
            <p className="rv2" style={{ "--d": 0.16 }}>
              <Link className="btn b-ink" href={`${ws}#past`} style={{ "--fill": "var(--sun)" }}>See all past workshops{AR}</Link>
            </p>
          </div>
          <div className="pw">
            {past.map((w, i) => <PastCard key={w.id} w={w} viewer={viewer} style={{ "--d": 0.15 + i * 0.12 }} />)}
          </div>
        </section>
      )}
      <div style={{ display: "contents" }} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: fill(REST) }} />
      <section className="sec emb" id="people" data-dk style={{ background: "var(--grape)" }} aria-label="The people behind Cohorts" />
      <Footer viewer={viewer} whatsapp={whatsapp} />
    </div>
  );
}

const AR_HTML = '<span class="ar"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>';

/* Up next: the next workshop on its own TV, or "Coming soon" while we plan one. */
function UpNext({ next, whatsapp, hasPast }) {
  const live = next?.state === "live";
  const names = next ? joinNames(next.hosts.map((h) => h.short)) : "";
  return (
    <section className="sec s-next" id="next" data-dk aria-labelledby="next-h">
      <div className="nx-l">
        <h2 className="disp rv2" id="next-h">Up <span className="it">next.</span></h2>
        {next ? (
          <>
            <p className="sub rv2" style={{ "--d": 0.08 }}>{next.head} {next.italic}</p>
            <p className="rv2" style={{ "--d": 0.14 }}>
              {live
                ? `It’s on now, live on Google Meet.${names ? ` ${names} ${next.hosts.length > 1 ? "are" : "is"} teaching it.` : ""}`
                : `${fmt(next.start, { weekday: "long", day: "numeric", month: "long" })}, ${clock(next.start)} IST, live on Google Meet.${names ? ` ${names} ${next.hosts.length > 1 ? "teach" : "teaches"} it, and you can ask questions while it’s on.` : ""}`}
            </p>
            <div className="acts rv2" style={{ "--d": 0.2 }}>
              <Link className="btn b-ink" href={`/workshops/${next.slug}#seat`}>
                {next.spot?.saved ? (live ? "Join now" : "Your spot is saved") : next.left > 0 ? "Save your spot" : "See the workshop"}{AR}
              </Link>
              <Link className="tlink" href={`/workshops/${next.slug}`}>See what it covers</Link>
            </div>
          </>
        ) : (
          <>
            <p className="sub rv2" style={{ "--d": 0.08 }}>We’re planning the next one.</p>
            <p className="rv2" style={{ "--d": 0.14 }}>We post every new workshop in the WhatsApp group first, about a week before it’s on the workshops page.</p>
            <div className="acts rv2" style={{ "--d": 0.2 }}>
              <a className="btn b-ink" href={whatsapp} target="_blank" rel="noopener">Join the community{AR}</a>
              {hasPast && <a className="tlink" href="#past" data-jump="">See past workshops</a>}
            </div>
          </>
        )}
      </div>
      <div className="tvslot rv2" style={{ "--d": 0.15 }} id="nxslot" aria-hidden="true">
        <div className="tv3"><div className="bx">
          <div className="cab" />
          <div className="panel"><div className="dial"><div className="knob" /></div><div className="dial d2"><div className="knob k2" /></div><span className="read">CH 5</span><div className="grille"><i /><i /><i /><i /><i /></div></div>
          <div className="bez" />
          <div className="pic">
            <div className="sc s7 on"><div className="nxs">
              <p className="mono">{live ? "On now" : "Next workshop"}</p>
              {next ? (
                <>
                  <b>{fmt(next.start, { day: "numeric" })}<br />{fmt(next.start, { month: "short" })}.</b>
                  <p className="facts mono"><span>{fmt(next.start, { weekday: "long" })}</span><span>{clock(next.start)} IST</span><span>Google Meet</span></p>
                </>
              ) : (
                <>
                  <b>Coming<br />soon.</b>
                  <p className="facts mono"><span>One topic</span><span>Live on Google Meet</span><span>Recorded</span></p>
                </>
              )}
            </div></div>
            <div className="scan" style={{ opacity: 1 }} />
          </div>
        </div></div>
      </div>
      <p className="vh">
        {next
          ? `Next workshop: ${fmt(next.start, { weekday: "long", day: "numeric", month: "long" })}, ${clock(next.start)} IST, live on Google Meet.`
          : "Next workshop: coming soon. One topic, live on Google Meet, and recorded."}
      </p>
    </section>
  );
}
