"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/app/AppShell";
import { Cover, Head, NotifySwitch, PLAY, DOC, DL, CAL, BACK } from "@/components/app/bits";
import { AR } from "@/components/site/bits";
import { fmt, clock, shortDate, longDate, joinNames } from "@/lib/cohorts/format";

/* One past workshop, signed in (the design's app-workshops.html, detail):
   the recording with its chapters, what we covered, the kit, what people said,
   and "Keep going" (the next workshop and more recordings).
   A workshop that has ended but has no recording yet shows "It goes up here soon". */

const KIT_COLORS = ["var(--sun)", "var(--mint)", "var(--lilac)"];

function secs(t) {
  const p = String(t || "0").split(":").map((x) => +x || 0);
  return p.reduce((a, n) => a * 60 + n, 0);
}

export default function MyWorkshop({ viewer, w, next, others, total, whatsapp }) {
  const chapters = (w.chapters || []).map((c) => ({ t: c.t || c[0] || "0:00", title: c.title || c[1] || "" }));
  const by = joinNames(w.hosts.map((h) => h.short));
  const soon = w.state === "ended";

  const faces = (
    <span className="ws-fs" aria-hidden="true">
      {w.hosts.map((h) => (
        <i key={h.id} style={{ "--c": h.color }}>{h.stamp && <img src={h.stamp} alt="" width="468" height="522" />}</i>
      ))}
    </span>
  );
  const back = <Link className="tl ws-back" href="/me/workshops">{BACK}All workshops</Link>;
  const title = <h1 className="disp" tabIndex={-1}><Head w={w} /></h1>;

  const about = (
    <section className="ws-sec ws-ab2" aria-labelledby="h-ab">
      <div className="ws-abl">
        <h2 className="disp ws-st" id="h-ab">About this <span className="it">workshop.</span></h2>
        <p className="ws-abp">{w.about}</p>
      </div>
      {w.covers.length > 0 && (
        <div className="ws-ln2">
          <h3 className="k">What we covered</h3>
          <ol className="ws-cv">
            {w.covers.map((c, i) => (
              <li key={i}><span className="n" aria-hidden="true">{i + 1}</span><span className="t">{c}</span></li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );

  const keepGoing = <KeepGoing w={w} next={next} others={others} total={total} viewer={viewer} whatsapp={whatsapp} />;

  if (soon) {
    return (
      <AppShell page="myws" viewer={viewer} current="workshops">
        {back}
        <section className="c1-stage">
          <div className="c1-top"><div><p className="k">Workshop · {shortDate(w.start)}</p>{title}</div></div>
          <ul className="c1-meta"><li>{longDate(w.start)}</li><li className="ws-by">{faces}Taught by {by}</li></ul>
          <div className="ws-soon">
            <div className="ws-soonc"><Cover w={w} /></div>
            <div className="ws-soonm">
              <h2 className="disp">It goes up here <span className="it">soon.</span></h2>
              <p>The recording and the kit go up on this page soon. Everyone who had a spot gets an email when they’re here.</p>
            </div>
          </div>
        </section>
        <div className="c1-body">{about}</div>
        {keepGoing}
      </AppShell>
    );
  }

  return (
    <AppShell page="myws" viewer={viewer} current="workshops">
      {back}
      <section className="c1-stage">
        <div className="c1-top">
          <div><p className="k">Workshop · Recorded {shortDate(w.start)}</p>{title}</div>
          {(w.yt || w.recordingUrl) && <YouTubeBtn w={w} />}
        </div>
        <ul className="c1-meta">
          {w.joined && <li className="ws-jn2">You joined it live</li>}
          <li>{longDate(w.start)}</li>
          {w.len && <li>{w.len}</li>}
          {chapters.length > 0 && <li>{chapters.length} chapters</li>}
          <li className="ws-by">{faces}Taught by {by}</li>
        </ul>
        <Player w={w} chapters={chapters} />
      </section>
      <div className="c1-body">
        {about}
        <Kit w={w} />
        {w.said.length > 0 && (
          <section className="ws-sec" aria-labelledby="h-said">
            <div className="ws-sh"><h2 className="disp ws-st" id="h-said">What people <span className="it">said.</span></h2><p>What people told us after this workshop.</p></div>
            <div className="ws-qs">
              {w.said.map((q, i) => (
                <figure key={i} style={{ "--c": `var(--${q.color})`, ...(q.color === "grape" ? { "--t": "var(--cream)" } : {}), "--r": `${i % 2 ? 1.2 : -1.4}deg` }}>
                  <blockquote>“{q.text}”</blockquote>
                  <figcaption>{q.name}<span>{q.who}</span></figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}
      </div>
      {keepGoing}
    </AppShell>
  );
}

function YouTubeBtn({ w }) {
  const href = w.yt ? `https://www.youtube.com/watch?v=${w.yt}` : w.recordingUrl;
  return (
    <a className="ws-yt" href={href} target="_blank" rel="noopener">
      {w.yt ? (
        <svg viewBox="0 0 28 20" aria-hidden="true"><path fill="#FF0000" d="M27.4 3.1A3.5 3.5 0 0 0 24.9.6C22.7 0 14 0 14 0S5.3 0 3.1.6A3.5 3.5 0 0 0 .6 3.1C0 5.3 0 10 0 10s0 4.7.6 6.9a3.5 3.5 0 0 0 2.5 2.5C5.3 20 14 20 14 20s8.7 0 10.9-.6a3.5 3.5 0 0 0 2.5-2.5C28 14.7 28 10 28 10s0-4.7-.6-6.9z" /><path fill="#fff" d="M11.2 14.3l7.3-4.3-7.3-4.3z" /></svg>
      ) : null}
      {w.yt ? "Watch on YouTube" : "Open the recording"}<span className="sr"> (opens in a new tab)</span>
    </a>
  );
}

/* The video and its chapters side by side. Pressing play (or a chapter) swaps the cover for the YouTube player. */
function Player({ w, chapters }) {
  const [at, setAt] = useState(null); // seconds, once playing
  const [cur, setCur] = useState(-1);
  const pl = useRef(null);

  const play = (s, i, far) => {
    setAt(s);
    setCur(i ?? -1);
    if (far || matchMedia("(max-width:899px)").matches) {
      pl.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    }
  };

  const origin = typeof location !== "undefined" ? `&origin=${encodeURIComponent(location.origin)}` : "";
  return (
    <div className="c1-main">
      <div className="c1-scr">
        <div className={`ws-pl${at !== null && !w.yt ? " ws-nov" : ""}`} id="pl" ref={pl}>
          {at !== null && w.yt ? (
            <iframe
              key={at}
              src={`https://www.youtube.com/embed/${encodeURIComponent(w.yt)}?autoplay=1&rel=0&playsinline=1&start=${at}${origin}`}
              title="Workshop recording"
              referrerPolicy="strict-origin-when-cross-origin"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          ) : (
            <button type="button" className="ws-pf" aria-label={`Play the recording of ${w.title}`} onClick={() => play(0)}>
              <Cover w={w} />
              <span className="ws-pbn"><i>{PLAY}</i><span>Play{w.len ? ` · ${w.len}` : ""}</span></span>
            </button>
          )}
          {at !== null && !w.yt && (
            <p className="ws-nomsg" role="status">
              This recording plays outside Cohorts. <a href={w.recordingUrl} target="_blank" rel="noopener">Open the recording</a>
            </p>
          )}
        </div>
      </div>
      {chapters.length > 0 && (
        <div className="c1-side">
          <h2 className="k">Chapters</h2>
          <div className="c1-tl" style={{ "--n": chapters.length }} role="list" aria-label="Chapters">
            {chapters.map((c, i) => (
              <button key={i} type="button" role="listitem" aria-current={cur === i ? "true" : undefined} onClick={() => play(secs(c.t), i)}>
                <time>{c.t}</time><span>{c.title}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* The kit: each file opens through /api/kit/<id>, which checks the session. ?kit=<id> or #kit-<id> highlights one. */
function Kit({ w }) {
  const [hl, setHl] = useState("");
  useEffect(() => {
    const m = /^#kit-(.+)$/.exec(location.hash);
    if (!m) return;
    setHl(m[1]);
    const row = document.getElementById(`kit-${m[1]}`);
    requestAnimationFrame(() => {
      row?.scrollIntoView({ block: "center" });
      row?.querySelector("a")?.focus({ preventScroll: true });
    });
  }, []);
  if (!w.kit.length) return null;
  return (
    <section className="ws-sec" id="kit" aria-labelledby="h-kit">
      <div className="ws-sh">
        <h2 className="disp ws-st" id="h-kit">The <span className="it">kit.</span></h2>
        <p>{w.kit.length === 1 ? "One PDF that goes with this workshop." : `${["", "", "Two", "Three", "Four", "Five", "Six"][w.kit.length] || w.kit.length} PDFs that go with this workshop.`}</p>
      </div>
      <ul className="ws-kg">
        {w.kit.map((k, i) => (
          <li key={k.id} className={`ws-kc${hl === String(k.id) ? " ws-hl" : ""}`} id={`kit-${k.id}`} style={{ "--c": KIT_COLORS[i % 3] }}>
            <span className="ws-ki" aria-hidden="true"><span>PDF</span>{DOC}</span>
            <b>{k.title}</b>
            <span className="ws-kd">{k.line}{k.size ? ` · ${k.size}` : ""}</span>
            <a className="ws-get" href={k.url} download>{DL}Download<span className="sr"> the {k.title.toLowerCase()} for {w.title}</span></a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function KeepGoing({ next, others, total, viewer, whatsapp }) {
  const nx = next && next.state !== "cancelled" ? (
    <div className="ws-kn">
      <span className="ws-nxi" aria-hidden="true">{CAL}</span>
      <p className="k">Next workshop</p>
      <h3><Head w={next} /></h3>
      <p className="ws-knp">{fmt(next.start, { weekday: "long" })}, {fmt(next.start, { day: "numeric", month: "long" })}, {clock(next.start)} IST · Live on Google Meet</p>
      <div className="acts"><Link className="btn b-ink" href="/me/workshops#coming">{next.spot?.saved ? "See your spot" : "Save your spot"}{AR}</Link></div>
    </div>
  ) : (
    <div className="ws-kn">
      <span className="ws-nxi" aria-hidden="true">{CAL}</span>
      <p className="k">Next workshop</p>
      <h3>Nothing scheduled <span className="it">yet.</span></h3>
      <p className="ws-knp">The WhatsApp group hears about it about a week before it’s listed.</p>
      <NotifySwitch initial={viewer.notify} compact />
      <a className="tl" href={whatsapp} target="_blank" rel="noopener">Join the community</a>
    </div>
  );
  const more = others.length > 0 && (
    <div className="ws-km">
      <div className="ws-ph">
        <h3 className="k">More recordings</h3>
        <Link className="tl" href="/me/workshops#past">{total > 4 ? `All ${total} workshops` : "All workshops"}</Link>
      </div>
      <ul className="ws-kml">
        {others.map((o) => (
          <li key={o.slug}>
            <Link className="ws-kmi" href={`/me/workshops/${o.slug}`}>
              <Cover w={o} small />
              <span className="tx">
                <b>{o.title}</b>
                <small>{shortDate(o.start)} · Taught by {joinNames(o.hosts.map((h) => h.short))}</small>
                <small className="ws-km2">{[o.len, o.chapters.length ? `${o.chapters.length} chapters` : ""].filter(Boolean).join(" · ")}</small>
              </span>
              <span className="go" aria-hidden="true">{AR}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <section className="ws-sec ws-kg3" aria-labelledby="h-kg">
      <h2 className="disp ws-st" id="h-kg">Keep <span className="it">going.</span></h2>
      <div className={`ws-kgp${more ? "" : " solo"}`}>{nx}{more}</div>
    </section>
  );
}
