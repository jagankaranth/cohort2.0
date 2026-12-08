import Link from "next/link";
import { Fragment } from "react";
import { shortDate } from "@/lib/cohorts/format";
import { cssVars } from "@/lib/cohorts/people";

/* The arrow that ends a button. */
export const AR = (
  <span className="ar">
    <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
  </span>
);

/* Where a workshop's page is for this person: signed in, a past workshop opens in
   their Workshops page (with the recording and the kit); otherwise the public page. */
export function workshopHref(w, viewer) {
  return viewer ? `/me/workshops/${w.slug}` : `/workshops/${w.slug}`;
}

/* A past workshop's card: the cover with the teachers on their colours. */
export function PastCard({ w, viewer, style, className = "rv2" }) {
  const n = w.hosts.length;
  const soon = w.state === "ended";
  const d = shortDate(w.start);
  const kind = n === 1 ? " ksolo" : n === 2 ? " kduo" : "";
  return (
    <Link
      className={className}
      style={style}
      href={workshopHref(w, viewer)}
      aria-label={`${w.title.replace(/\.$/, "")}. Workshop from ${d}, ${soon ? "recording on its way" : "recording available"}.`}
    >
      <span className={`th${kind}`}>
        <span className="kmeta">
          <span className={`kbadge${soon ? " ksoon" : ""}`}><i />{soon ? "Recording on its way" : "Recording available"}</span>
          <span className="kdt">{d}</span>
        </span>
        <span className="kti">
          <PosterTitle w={w} />
          {w.tag && <em>{w.tag}</em>}
        </span>
        <span className="klbl">View workshop</span>
        <span className="kgo"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>
        <span className="ktiles">
          {w.hosts.map((h) => (
            <span className="ktile" key={h.id} style={{ "--b": h.color }}>
              <img loading="lazy" src={h.clean} alt={n > 1 ? h.short : h.name} style={n > 2 ? cssVars(h.crop) : undefined} />
              <b>{n > 1 ? h.short : h.name}</b>
            </span>
          ))}
        </span>
      </span>
      <span className="mt mono"><span>{d}</span><span>{soon ? "Recording soon" : "Recorded"}</span></span>
    </Link>
  );
}

/* The title on a card or poster. When the team set the line breaks by hand (w.lines) they are
   used as given, like the design's cover text; otherwise the title is balanced across its lines. */
export function PosterTitle({ w }) {
  if (w.lines && w.lines.length) {
    return <b>{w.lines.map((l, i) => <Fragment key={i}>{i > 0 && <br />}{l}</Fragment>)}</b>;
  }
  return <b style={{ textWrap: "balance" }}>{w.head} {w.italic}</b>;
}
