"use client";

import Link from "next/link";
import Logo from "./Logo";
import AccountMenu from "./AccountMenu";
import PhoneMenu from "./PhoneMenu";
import { firstName } from "@/lib/cohorts/format";

/* The public top bar. Signed out: Workshops, Log in and Join the community.
   Signed in: one Workshops link (to their Workshops page) and their first name
   and initial, which opens the account menu. */
export default function TopBar({ viewer, whatsapp, current, logoHref, logoLabel }) {
  const first = firstName(viewer?.name) || "You";
  return (
    <header className="bar">
      <Logo {...(logoHref ? { href: logoHref } : {})} {...(logoLabel ? { label: logoLabel } : {})} />
      <div className="rt">
        {viewer ? (
          <>
            <Link className="toplink login cs-ws" href="/me/workshops">Workshops</Link>
            <AccountMenu className="cs-me" label={first}>
              <span>{first}</span>
              <i aria-hidden="true">{first.charAt(0).toUpperCase()}</i>
            </AccountMenu>
          </>
        ) : (
          <>
            <Link className="toplink" href="/workshops" {...(current === "workshops" ? { "aria-current": "page" } : {})}>Workshops</Link>
            <Link className="toplink login" href="/login">Log in</Link>
            <a className="topcta" href={whatsapp} target="_blank" rel="noopener">Join the community</a>
          </>
        )}
        <PhoneMenu viewer={viewer} whatsapp={whatsapp} />
      </div>
    </header>
  );
}
