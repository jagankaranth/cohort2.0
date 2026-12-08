import Link from "next/link";
import "@/styles/design/notfound.css";
import { getViewer } from "@/lib/cohorts/viewer";
import { getSettings } from "@/lib/cohorts/settings";

export const metadata = { title: "Page not found", robots: { index: false } };

const BUBBLE = (
  <g transform="rotate(-4 60 88)">
    <path d="M34.2 82L25 108L52.6 82Z" fill="#2BD99F" stroke="#2BD99F" strokeWidth="7" strokeLinejoin="round" />
    <rect x="14" y="18" width="92" height="70" rx="30.8" fill="#2BD99F" />
    <g fill="#1E1A2E"><ellipse cx="46.2" cy="47.4" rx="4.2" ry="5.2" /><ellipse cx="73.8" cy="47.4" rx="4.2" ry="5.2" /></g>
  </g>
);
const ARROW = <span className="ar" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>;

/* 404.html: any address that doesn't exist. Signed in, the bar and the
   links point at their own Workshops page instead of Log in / the public list. */
export default async function NotFound() {
  let viewer = null;
  try { viewer = await getViewer(); } catch {}
  const { whatsapp } = await getSettings();
  const ws = viewer ? "/me/workshops" : "/workshops";

  return (
    <div className="pg-notfound">
      <header className="bar">
        <Link className="lock" href="/" aria-label="Cohorts home">
          <svg viewBox="14 18 92 96" aria-hidden="true">{BUBBLE}</svg>
          <span className="lw" aria-hidden="true">cohorts<small className="lby">by rockpaperscissors</small></span>
        </Link>
        <div className="rt">
          <Link className="toplink" href={ws}>Workshops</Link>
          {viewer ? (
            <Link className="toplink login" href="/me/account">Your account</Link>
          ) : (
            <>
              <Link className="toplink login" href="/login">Log in</Link>
              <a className="topcta" href={whatsapp} target="_blank" rel="noopener">Join the community</a>
            </>
          )}
        </div>
      </header>
      <main>
        <Link className="bub" href="/" aria-label="Cohorts, home page">
          <svg viewBox="6 8 110 106" aria-hidden="true">{BUBBLE}</svg>
        </Link>
        <h1 className="disp">This page <span className="it">isn’t here.</span></h1>
        <p>The link might be old, or have a typo in it. Try one of these instead.</p>
        <nav aria-label="Pages on Cohorts">
          <ul className="go">
            <li><Link className="btn" href="/">Home{ARROW}</Link></li>
            <li><Link className="tl" href={ws}>Workshops</Link></li>
            <li><Link className="tl" href={`${ws}#past`}>Past workshops</Link></li>
          </ul>
        </nav>
      </main>
    </div>
  );
}
