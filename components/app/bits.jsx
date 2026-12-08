"use client";

import { useState } from "react";
import { fmt, clock, shortDate } from "@/lib/cohorts/format";
import { PosterTitle } from "@/components/site/bits";
import { cssVars } from "@/lib/cohorts/people";
import { setNotify } from "@/app/actions/account";
import { useToast } from "./AppShell";

/* Pieces shared by the member pages, from the design's app-workshops.html. */

export const PLAY = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z" /></svg>;
export const DOC = <svg className="ws-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l4 4v14H6z" /><path d="M15 3v4h4" /></svg>;
export const CAL = <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>;
export const DL = <svg className="ws-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>;
export const BACK = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>;

/* The workshop's title with its italic end. */
export function Head({ w }) {
  return <>{w.head} <span className="it ws-nw">{w.italic}</span></>;
}

/* The landing page's workshop cover: title and line, a badge, each teacher on their colour. */
export function Cover({ w, label = "", small = false }) {
  const solo = w.hosts.length === 1;
  const upcoming = w.state === "upcoming" || w.state === "live";
  const cx = w.state === "cancelled";
  const soon = w.state === "ended";
  const badge = cx ? "Cancelled" : upcoming ? "Coming up" : soon ? "Recording on its way" : "Recording available";
  const date = upcoming || cx ? `${fmt(w.start, { day: "numeric", month: "short" })}, ${clock(w.start)}` : shortDate(w.start);
  return (
    <span className={`kc${small ? " km" : ""}`} aria-hidden="true">
      <span className={`th${solo ? " ksolo" : ""}`}>
        <span className="kmeta">
          <span className={`kbadge${cx ? " cx" : upcoming ? " live" : soon ? " soon" : ""}`}><i />{badge}</span>
          <span className="kdt">{date}</span>
        </span>
        <span className="kti">
          <PosterTitle w={w} />
          {w.tag && <em>{w.tag}</em>}
        </span>
        <span className="klbl">{label}</span>
        <span className="kgo"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>
        <span className="ktiles" style={{ "--n": w.hosts.length }}>
          {w.hosts.map((h) => (
            <span className="ktile" key={h.id} style={{ "--b": solo ? "var(--lilac)" : h.color }}>
              <img loading="lazy" src={h.clean} alt="" style={solo ? undefined : cssVars(h.crop)} />
              <b>{solo ? h.name : h.short}</b>
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}

/* "Email me when a workshop is announced", saved to the profile. */
export function NotifySwitch({ initial, email, compact = false, id }) {
  const [on, setOn] = useState(!!initial);
  const say = useToast();
  const flip = async () => {
    const next = !on;
    setOn(next);
    const r = await setNotify(next);
    if (!r.ok) {
      setOn(!next);
      return say(r.error);
    }
    say(next ? "We’ll email you when the next workshop is announced." : "We won’t email you about new workshops.");
  };
  return (
    <button className={`ws-sw${compact ? " ws-sw2" : ""}`} type="button" role="switch" aria-checked={on} id={id} onClick={flip}>
      <span className="ws-tr" aria-hidden="true" />
      <span><b>Email me when a workshop is announced</b>{!compact && email && <small>To {email}</small>}</span>
    </button>
  );
}

export function WaLine({ whatsapp }) {
  return (
    <>
      <p>The WhatsApp group hears about it first, about a week before it’s here.</p>
      <a className="tl" href={whatsapp} target="_blank" rel="noopener">Join the community<span className="sr"> (opens WhatsApp in a new tab)</span></a>
    </>
  );
}
