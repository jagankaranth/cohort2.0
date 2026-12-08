import Link from "next/link";

const GO = (
  <em className="go">
    <svg viewBox="0 0 24 24">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  </em>
);

/* The site footer. The Bubble's motion is run by useShell (components/site/useShell.js). */
export default function Footer({ viewer, whatsapp }) {
  const links = [
    [viewer ? "/me/workshops#coming" : "/workshops#upcoming", "Upcoming workshops", "See what’s next"],
    [viewer ? "/me/workshops#past" : "/workshops#past", "Past workshops", "Watch the recordings"],
    [viewer ? "/me/workshops" : "/login?next=%2Fme%2Fworkshops", "Workshops", "Yours, once you log in"],
    ["/#soon", "Portfolio review", "Coming soon"],
    ["/#soon", "1:1 sessions", "Coming soon"],
    [whatsapp, "WhatsApp group", "Hear about new workshops first", true],
    ["mailto:cohorts@rockpaperscissors.studio", "Email us", "cohorts@rockpaperscissors.studio", "mail"],
  ];
  return (
    <footer className="ft" id="ft">
      <div className="fin2">
        <p className="fnote">
          Cohorts is run by the designers at rockpaperscissors. We teach what we’ve learned working in the industry.
        </p>
        <nav className="fls" aria-label="Footer">
          {links.map(([href, b, s, ext], i) =>
            ext ? (
              <a key={b} href={href} {...(ext === true ? { target: "_blank", rel: "noopener" } : {})} style={{ "--i": i }}>
                <i className="ln"><b>{b}</b></i>
                {GO}
                <span>{s}</span>
              </a>
            ) : (
              <Link key={b} href={href} style={{ "--i": i }}>
                <i className="ln"><b>{b}</b></i>
                {GO}
                <span>{s}</span>
              </Link>
            )
          )}
        </nav>
        <div className="fend">
          <span>© {new Date().getFullYear()} RPS Cohorts</span>
          <a href="https://rockpaperscissors.studio/">About RPS</a>
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <a href="#top" id="totop">Back to the top ↑</a>
        </div>
      </div>
      <div className="gb" id="gb" aria-hidden="true">
        <svg viewBox="6 8 110 106">
          <g className="gbb">
            <g transform="rotate(-4 60 88)">
              <path d="M34.2 82L25 108L52.6 82Z" fill="#FFF7EC" stroke="#FFF7EC" strokeWidth="7" strokeLinejoin="round" />
              <rect x="14" y="18" width="92" height="70" rx="30.8" fill="#FFF7EC" />
              <g className="gbl">
                <g className="gbe" fill="#1E1A2E">
                  <ellipse cx="46.2" cy="47.4" rx="4.2" ry="5.2" />
                  <ellipse cx="73.8" cy="47.4" rx="4.2" ry="5.2" />
                </g>
                <g className="gbh" fill="none" stroke="#1E1A2E" strokeWidth="2.6" strokeLinecap="round">
                  <path d="M41.5 49 Q46.2 42.5 50.9 49" />
                  <path d="M69.1 49 Q73.8 42.5 78.5 49" />
                </g>
              </g>
            </g>
          </g>
        </svg>
      </div>
    </footer>
  );
}
