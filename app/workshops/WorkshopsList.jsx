"use client";

import Link from "next/link";
import SitePage from "@/components/site/SitePage";
import { AR, PastCard } from "@/components/site/bits";
import { fmt, clock, longDate, dayMonth } from "@/lib/cohorts/format";

/* workshops.html: what's coming up, then the past workshops. Signed out only
   (signed in, /workshops goes to their Workshops page). */
export default function WorkshopsList({ data, whatsapp }) {
  return (
    <SitePage page="workshops" whatsapp={whatsapp} current="workshops">
      <section className="sec s-top" id="upcoming" aria-labelledby="pg-h">
        <div className="hd">
          <div className="hl">
            <h1 className="disp" id="pg-h">All <span className="it">workshops.</span></h1>
            <p className="sub" style={{ marginTop: "clamp(14px,2svh,22px)" }}>
              One topic at a time, live on Google Meet. Ask us anything while we teach. We record every workshop, so you can watch it again.
            </p>
          </div>
        </div>
        <div aria-live="polite">
          {!data ? <LoadError /> : data.coming.length ? data.coming.map((w) => <Coming key={w.id} w={w} whatsapp={whatsapp} />) : <Nothing whatsapp={whatsapp} />}
        </div>
      </section>

      {data && data.past.length > 0 && (
        <section className="sec s-past" id="past" aria-labelledby="past-h">
          <div className="hd">
            <div className="hl">
              <h2 className="disp rv2" id="past-h">Past <span className="it">workshops.</span></h2>
              <p className="sub rv2" style={{ "--d": 0.1 }}>Missed one? Log in and watch the recording whenever you like.</p>
            </div>
          </div>
          <div className="pw">
            {data.past.map((w, i) => <PastCard key={w.id} w={w} style={{ "--d": 0.15 + i * 0.12 }} />)}
          </div>
        </section>
      )}
    </SitePage>
  );
}

function LoadError() {
  return (
    <div className="up box">
      <div>
        <p className="mono">Workshops</p>
        <h2 className="disp mid">We couldn’t load <span className="it">the workshops.</span></h2>
        <p className="lead">Something went wrong on our side. Refresh the page to try again.</p>
      </div>
      <div className="acts">
        <button className="btn b-ink" type="button" onClick={() => location.reload()}>Refresh the page{AR}</button>
        <p className="note">Still not working? Write to us at <a className="tlink" href="mailto:cohorts@rockpaperscissors.studio">cohorts@rockpaperscissors.studio</a>.</p>
      </div>
    </div>
  );
}

function Nothing({ whatsapp }) {
  return (
    <div className="up box">
      <div>
        <p className="mono">Coming up</p>
        <h2 className="disp mid">Nothing scheduled <span className="it">yet.</span></h2>
        <p className="lead">We’re planning the next one. We post every new workshop in the WhatsApp group first, about a week before it’s listed here.</p>
      </div>
      <div className="acts">
        <a className="btn b-ink" href={whatsapp} target="_blank" rel="noopener">Join the community{AR}</a>
        <Link className="btn b-line" href={"/login?next=" + encodeURIComponent("/me/workshops#coming")}>Email me when one is announced</Link>
        <p className="note">Log in or sign up first, and we’ll email you when the next one is listed.</p>
      </div>
    </div>
  );
}

function Coming({ w, whatsapp }) {
  const day = fmt(w.start, { day: "numeric" });
  const mon = fmt(w.start, { month: "short", year: "numeric" });
  const href = `/workshops/${w.slug}`;
  if (w.state === "cancelled") {
    return (
      <div className="up has box up-cx">
        <div className="dt" aria-hidden="true"><div><b>{day}</b><span>{mon}</span></div><p>Cancelled</p></div>
        <div className="upx">
          <div>
            <p className="mono">Cancelled</p>
            <h2 className="disp"><Link className="upl" href={href}>{w.title}</Link></h2>
            <p className="when"><span>It was planned for {dayMonth(w.start)}.</span></p>
            <p className="lead">We’ve cancelled this workshop. If you had a spot, we’ve emailed you, and there’s nothing else to do. The WhatsApp group hears about the next one first.</p>
          </div>
          <div className="acts">
            <a className="btn b-ink" href={whatsapp} target="_blank" rel="noopener">Join the community{AR}</a>
            <Link className="tlink" href={href}>See the workshop</Link>
          </div>
        </div>
      </div>
    );
  }
  const tm = clock(w.start);
  const full = w.left <= 0;
  return (
    <div className="up has box">
      <div className="dt" aria-hidden="true"><div><b>{day}</b><span>{mon}</span></div><p>{fmt(w.start, { weekday: "long" })}<br />{tm} IST</p></div>
      <div className="upx">
        <div>
          <p className="mono">{w.state === "live" ? "On now" : "Coming up"}</p>
          <h2 className="disp"><Link className="upl" href={href}>{w.title}</Link></h2>
          <p className="when"><span className="up-sr">{longDate(w.start)}, {tm} IST. </span><span>Live on Google Meet</span></p>
          <p className="lead">You can ask questions while we teach, and we answer them as we go.{full ? " Every spot is taken." : ""}</p>
        </div>
        <div className="acts">
          <Link className="btn b-ink" href={href + "#seat"}>{full ? "See the workshop" : "Save your spot"}{AR}</Link>
          <Link className="tlink" href={href}>See what it covers</Link>
        </div>
      </div>
    </div>
  );
}
