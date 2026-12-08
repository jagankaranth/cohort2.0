"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import SitePage from "@/components/site/SitePage";
import { AR, PastCard, PosterTitle } from "@/components/site/bits";
import { fmt, clock, shortDate, joinNames } from "@/lib/cohorts/format";
import { cssVars } from "@/lib/cohorts/people";
import SpotPanel from "./SpotPanel";

/* workshop.html: one workshop.
   Past (signed out only; signed in it opens in /me/workshops): title, the locked player, what it covered, the locked kit,
   what people said, what an account gets you. Upcoming: the cover, the spot panel, what it covers, how it runs, who teaches. */

const LOCK = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
    <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
  </svg>
);
const COL = ["sun", "tom", "mint", "lilac"];

export default function WorkshopView({ w, viewer, whatsapp, past, next }) {
  const key = w ? w.slug : "nf";
  return (
    <SitePage page="workshop" viewer={viewer} whatsapp={whatsapp} shellKey={key}>
      {!w ? <NotFound /> : w.state === "past" ? (
        <Past w={w} whatsapp={whatsapp} past={past} next={next} />
      ) : (
        <Upcoming w={w} viewer={viewer} whatsapp={whatsapp} past={past} />
      )}
    </SitePage>
  );
}

function NotFound() {
  return (
    <section className="sec s-top nf" aria-labelledby="nf-h">
      <p className="mono wmeta">Workshops</p>
      <h1 className="disp" id="nf-h">We couldn’t find <span className="it">that workshop.</span></h1>
      <p className="lead">Check the link you followed. You can also see every workshop we’ve taught, and watch the recordings.</p>
      <div className="acts">
        <Link className="btn b-ink" href="/workshops">See all workshops{AR}</Link>
        <Link className="tlink" href="/">Go to the home page</Link>
      </div>
    </section>
  );
}

function MoreWhatsApp({ whatsapp }) {
  return (
    <div className="wq-mc rv2">
      <div className="wq-mh"><p className="mono">Want to get notified?</p></div>
      <div className="nxc box">
        <div>
          <h2 className="disp mid">Join the WhatsApp <span className="it">group.</span></h2>
          <p className="lead">We post every new workshop there first, about a week before it’s on the workshops page.</p>
        </div>
        <div><a className="btn b-ink" href={whatsapp} target="_blank" rel="noopener">Join the community{AR}</a></div>
      </div>
    </div>
  );
}

/* ---------- a past workshop, signed out ---------- */
function Past({ w, whatsapp, past, next }) {
  const GO = "/login?next=" + encodeURIComponent(`/me/workshops/${w.slug}`);
  const n = w.hosts.length;
  const names = joinNames(w.hosts.map((h) => h.short));
  const plain = w.title.replace(/\.$/, "");
  const other = past.find((p) => p.slug !== w.slug);
  const kitFiles = w.kit.length ? w.kit : [];
  return (
    <>
      <section className="sec s-top wq" aria-labelledby="wk-h">
        <div className="wq-hd">
          <div className="wq-t">
            <p className="wq-st"><span className="wq-badge"><i />Recording available</span><span>Recorded on {shortDate(w.start)}</span></p>
            <h1 className="wq-h" id="wk-h">{w.head} {w.italic} {w.tag && <em>{w.tag}</em>}</h1>
          </div>
          <div className="wq-pl" style={{ "--n": n }}>
            <div className="wq-tiles" aria-hidden="true">
              {w.hosts.map((h) => (
                <span className="wq-tile" key={h.id} style={{ "--b": h.color }}>
                  <img src={h.clean} alt="" />
                  <b>{n > 1 ? h.short : h.name}</b>
                </span>
              ))}
            </div>
            <Link className="wq-go" href={GO} aria-label={`Log in to access the recording of ${plain}`}>
              <span className="wq-pb">{LOCK}</span>
              <span className="wq-pt">Log in to access{w.len && <small>{w.len}</small>}</span>
            </Link>
          </div>
          <div className="wq-r">
            <p className="wq-lead">{w.about}</p>
            <div className="wq-by">
              <span className="wq-faces" aria-hidden="true">
                {w.hosts.map((h) => <img key={h.id} src={h.face} alt="" style={{ "--c": h.color }} />)}
              </span>
              <p>{w.len && <><b>{w.len}</b> · </>}Taught by {names}</p>
            </div>
            <div className="wq-acts"><Link className="btn b-ink" href={GO}>Log in to access{AR}</Link></div>
            <p className="wq-note">No account yet? You can sign up there too.</p>
          </div>
        </div>

        <section className="wq-sc wq-cov" aria-labelledby="uw-h1">
          <h2 className="disp mid" id="uw-h1">What it <span className="it">covered.</span></h2>
          <div className="wq-cg">
            <ol className="wq-pts">
              {w.covers.map((c, i) => (
                <li key={i} style={{ "--c": `var(--${COL[i % 4]})` }}><span aria-hidden="true">0{i + 1}</span>{c}</li>
              ))}
            </ol>
            {kitFiles.length > 0 && (
              <aside className="wq-kit uw-s wp-kit" aria-labelledby="uw-h2">
                <h2 id="uw-h2">The <span className="it">kit.</span></h2>
                <p>{kitFiles.length === 1 ? "A PDF" : `${["", "One", "Two", "Three", "Four", "Five"][kitFiles.length] || kitFiles.length} PDFs`} to go with the recording. Log in to get {kitFiles.length === 1 ? "it" : "them"}.</p>
                <ul>
                  {kitFiles.map((f) => (
                    <li key={f.id}><div><b>{f.title}</b><small>{f.line}</small></div><span>{LOCK}PDF</span></li>
                  ))}
                </ul>
                <div className="acts"><Link className="btn b-line" href={GO}>Log in to get the kit</Link></div>
              </aside>
            )}
          </div>
        </section>

        {w.said.length > 0 && (
          <section className="wq-sc wq-said" aria-labelledby="uw-h4">
            <div>
              <h2 className="disp mid" id="uw-h4">What people <span className="it">said.</span></h2>
              <p className="wp-qn">What people told us after this workshop.</p>
            </div>
            <div className="wp-qs">
              {w.said.map((q, i) => (
                <figure key={i} style={{ "--c": `var(--${q.color})`, ...(q.color === "grape" ? { "--t": "var(--cream)" } : {}), "--r": `${i % 2 ? 1.2 : -1.4}deg` }}>
                  <blockquote>“{q.text}”</blockquote>
                  <figcaption><b>{q.name}</b>{q.who}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        <section className="wq-acc" aria-labelledby="uw-h5">
          <h2 className="disp mid wq-ah" id="uw-h5">What you get with an <span className="it">account.</span></h2>
          <div className="wq-aa">
            <Link className="btn b-cr" href={GO}>Log in to access{AR}</Link>
            <p className="wq-note">No account yet? You can sign up there too.</p>
          </div>
          <ol className="wq-al">
            <li><b>This recording, and every past one</b><span>Watch them whenever you like, from your Workshops page.</span></li>
            <li><b>The kit for each workshop</b><span>The brief, the guide and the prompts that go with it.</span></li>
            <li><b>Your spot at the live workshops</b><span>Save your spot for the next one. We send the Google Meet link and a reminder on WhatsApp.</span></li>
          </ol>
        </section>
      </section>

      <section className="sec s-more" aria-label="More workshops">
        <div className="mgrid wq-more">
          {next ? (
            <div className="wq-mc rv2">
              <div className="wq-mh"><p className="mono">Up next</p></div>
              <div className="nxc box">
                <h2 className="disp mid">{next.head} <span className="it">{next.italic}</span></h2>
                <p className="lead">{fmt(next.start, { weekday: "long" })}, {fmt(next.start, { day: "numeric", month: "long" })}, live on Google Meet.</p>
                <div><Link className="btn b-ink" href={`/workshops/${next.slug}`}>See the workshop{AR}</Link></div>
              </div>
            </div>
          ) : (
            <MoreWhatsApp whatsapp={whatsapp} />
          )}
          {other && (
            <div className="wq-mc oth rv2" style={{ "--d": 0.1 }}>
              <div className="wq-mh"><p className="mono">The other workshop</p><Link className="tlink" href="/workshops#past">See all workshops</Link></div>
              <div className="pw"><PastCard w={other} className="" /></div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

/* ---------- upcoming, live, cancelled, or ended without a recording ---------- */
function Upcoming({ w, viewer, whatsapp, past }) {
  const CX = w.state === "cancelled";
  const ENDED = w.state === "ended" || w.state === "past";
  const mineInit = !!w.spot?.saved;
  const [mine, setMine] = useState(mineInit);
  const [left, setLeft] = useState(w.left);
  const FULL = left <= 0;
  const duo = w.hosts.length > 1;
  const shorts = w.hosts.map((h) => h.short);
  const n = w.hosts.length;

  const kitNames = w.kitCount ? ["the brief", "the guide", "the prompts"].slice(0, Math.min(3, w.kitCount)) : null;
  const steps = [
    ["The day before", "We send you the Google Meet link, by email and on WhatsApp."],
    ["On the day", duo ? `${joinNames(shorts)} teach it live. Ask in the chat, and they answer as they go.` : `${shorts[0] || "We"} teaches it live and answers questions from the chat as it goes.`],
  ];
  if (kitNames) steps.push(["Afterwards", `The kit goes on your Workshops page: ${joinNames(kitNames)}.`]);

  const others = past.filter((p) => p.slug !== w.slug);
  const badge = CX ? "Cancelled" : ENDED ? "Recording on its way" : w.state === "live" ? "On today" : "Coming up";

  return (
    <>
      <section className="sec s-top s-up" aria-labelledby="wk-h">
        <div className="uw">
          <div className="uw-a">
            <div className={`pw uw-cv${CX ? " uw-cx" : ""}`}>
              <div className={`th${n === 2 ? " kduo" : n === 1 ? " ksolo" : ""}`}>
                <span className="kmeta"><span className="kbadge"><i />{badge}</span><span className="kdt">{shortDate(w.start)}</span></span>
                <h1 className="kti" id="wk-h"><PosterTitle w={w} /> {w.tag && <em>{w.tag}</em>}</h1>
                <span className="ktiles" aria-hidden="true">
                  {w.hosts.map((h) => (
                    <span className="ktile" key={h.id} style={{ "--b": h.color }}>
                      <img src={h.clean} alt="" style={n > 2 ? cssVars(h.crop) : undefined} />
                      <b>{h.short}</b>
                    </span>
                  ))}
                </span>
              </div>
            </div>
          </div>

          <SpotPanel w={w} viewer={viewer} whatsapp={whatsapp} state={CX ? "cx" : ENDED ? "ended" : null} onChange={(r) => { setMine(!!r.spot?.saved); setLeft(r.left); }} />

          <div className="uw-b">
            <section className="uw-sc" aria-labelledby="uw-h1">
              <h2 className="disp mid" id="uw-h1">
                {ENDED ? <>What it <span className="it">covered.</span></> : CX ? <>What it was going to <span className="it">cover.</span></> : <>What it <span className="it">covers.</span></>}
              </h2>
              <p className="lead">{w.about}</p>
              <ol className="uw-l">
                {w.covers.map((c, i) => <li key={i}><span aria-hidden="true">0{i + 1}</span>{c}</li>)}
              </ol>
            </section>

            {!ENDED && !CX && (
              <section className="uw-sc" aria-labelledby="uw-h2">
                <h2 className="disp mid" id="uw-h2">How it <span className="it">runs.</span></h2>
                <ol className="uw-run" style={{ "--n": steps.length }}>
                  {steps.map(([h, p], i) => (
                    <li key={h}><span className="uw-dot" aria-hidden="true">{i + 1}</span><h3 className="disp">{h}</h3><p>{p}</p></li>
                  ))}
                </ol>
                {(!FULL || mine) && (
                  <p className="uw-cant"><b>Can’t make it after all?</b> Cancel your spot on this page or on your Workshops page, so someone else can have it.</p>
                )}
              </section>
            )}

            <section className="uw-sc" aria-labelledby="uw-h3">
              <h2 className="disp mid" id="uw-h3">
                {ENDED ? <>Who <span className="it">taught it.</span></> : CX ? <>Who was going to <span className="it">teach it.</span></> : <>Who you’ll learn <span className="it">from.</span></>}
              </h2>
              <ul className="uw-ts">
                {w.hosts.map((h) => {
                  const also = others.find((p) => p.hosts.some((x) => x.id === h.id));
                  return (
                    <li className="uw-t" key={h.id}>
                      <span className="uw-tp" style={{ "--c": h.color }} aria-hidden="true"><img src={h.face} alt="" width="300" height="400" loading="lazy" /></span>
                      <div>
                        <b className="disp">{h.name}</b>
                        <span>{h.role} at rockpaperscissors</span>
                        {also && <p>Also taught <Link className="tlink" href={viewer ? `/me/workshops/${also.slug}` : `/workshops/${also.slug}`}>{also.title.replace(/\.$/, "")}</Link></p>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        </div>
      </section>

      <section className="sec s-more" aria-label="More workshops">
        <div className="mgrid wq-more">
          {ENDED || CX || (FULL && !mine) ? (
            others.slice(0, 2).map((o, i) => (
              <div className="wq-mc oth rv2" key={o.slug} style={i ? { "--d": 0.1 } : undefined}>
                {i === 0 ? (
                  <div className="wq-mh"><p className="mono">Past workshops</p><Link className="tlink" href="/workshops#past">See all workshops</Link></div>
                ) : (
                  <div className="wq-mh" aria-hidden="true" />
                )}
                <div className="pw"><PastCard w={o} viewer={viewer} className="" /></div>
              </div>
            ))
          ) : (
            <>
              <MoreWhatsApp whatsapp={whatsapp} />
              {others[0] && (
                <div className="wq-mc oth rv2" style={{ "--d": 0.1 }}>
                  <div className="wq-mh"><p className="mono">The last workshop</p><Link className="tlink" href="/workshops#past">See all workshops</Link></div>
                  <div className="pw"><PastCard w={others[0]} viewer={viewer} className="" /></div>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}
