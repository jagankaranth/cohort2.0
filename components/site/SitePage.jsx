"use client";

import { useRef } from "react";
import TopBar from "./TopBar";
import Footer from "./Footer";
import useShell from "./useShell";

/* A public page: grain, skip link, top bar, the page's main, the footer.
   `page` names the stylesheet scope (.pg-<page>, from styles/design/<page>.css).
   Signed out, the bar has Workshops, Log in and Join the community.
   Signed in, it has one Workshops link (to their Workshops page) and their first
   name and initial, which opens the account menu. */
export default function SitePage({ page, viewer, whatsapp, current, className = "", shellKey, children, footer = true }) {
  const root = useRef(null);
  useShell(root, [shellKey]);

  return (
    <div className={`pg-${page} ${className}`.trim()} id="top" ref={root}>
      <div className="grain" aria-hidden="true" />
      <a className="skip" href="#main">Skip to the content</a>
      <TopBar viewer={viewer} whatsapp={whatsapp} current={current} />
      <main id="main" tabIndex={-1}>{children}</main>
      {footer && <Footer viewer={viewer} whatsapp={whatsapp} />}
    </div>
  );
}
