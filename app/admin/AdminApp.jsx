"use client";

import { useEffect, useRef } from "react";
import { startAdmin } from "@/components/admin/engine";
import { endSession } from "@/components/site/signOut";
import * as actions from "./actions";

const MARK =
  '<svg viewBox="14 18 92 96" aria-hidden="true"><g transform="rotate(-4 60 88)"><path d="M34.2 82L25 108L52.6 82Z" fill="#2BD99F" stroke="#2BD99F" stroke-width="7" stroke-linejoin="round"/><rect x="14" y="18" width="92" height="70" rx="30.8" fill="#2BD99F"/><g fill="#1E1A2E"><ellipse cx="46.2" cy="47.4" rx="4.2" ry="5.2"/><ellipse cx="73.8" cy="47.4" rx="4.2" ry="5.2"/></g></g></svg>';
const I = (d) => `<svg class="ad-ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

/* admin.html's body, as it is in the design. The engine fills #view and owns everything in here. */
const SHELL = `<a class="skip" href="#view">Skip to the page</a>
<header class="tb"><div class="wrap">
  <a class="lock" href="#overview" aria-label="Cohorts admin, overview">${MARK}cohorts</a>
  <span class="ad-tbl">Admin</span>
  <nav class="nav" aria-label="Admin"><a href="#overview">Overview</a><a href="#workshops">Workshops</a><a href="#members">Members</a><a href="#team">Team</a><a href="#settings">Settings</a><a class="ad-site" href="/me/workshops">Back to the site</a></nav>
  <a class="ad-out ad-site" href="/me/workshops">${I('<path d="M19 12H5M11 6l-6 6 6 6"/>')}Back to the site</a>
  <a class="me" href="#profile" data-label="Your profile" aria-label="Your profile"><span id="meName"></span><i class="av" id="meAv" aria-hidden="true"></i></a>
</div></header>
<div class="ad-shell">
  <nav class="ad-rail" aria-label="Admin">
    <ul>
      <li><a href="#overview">${I('<path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>')}Overview<span class="ad-rail-n" id="railN" hidden></span></a></li>
      <li><a href="#workshops">${I('<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>')}Workshops</a></li>
      <li><a href="#members">${I('<circle cx="9" cy="9" r="3.2"/><path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6s4.9 1.6 5.5 4.6"/><circle cx="17" cy="8" r="2.4"/><path d="M16 13.6c2.3.1 4 1.5 4.5 4"/>')}Members</a></li>
      <li><a href="#team">${I('<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.6 7-5.6s6.2 2 7 5.6"/>')}Team</a></li>
      <li><a href="#settings">${I('<circle cx="12" cy="12" r="3"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M5.6 18.4l1.6-1.6M16.8 7.2l1.6-1.6"/>')}Settings</a></li>
    </ul>
    <p class="ad-rail-f">Only people on the admin list can open these pages.</p>
  </nav>
  <main class="ad-main" id="view" tabindex="-1"></main>
</div>
<dialog class="ad-drw" id="drw" aria-label="Details"></dialog>
<dialog class="ad-dlg" id="dlg" aria-label="Confirm"></dialog>
<div class="toast" id="toast" role="status" aria-live="polite"></div>`;

export default function AdminApp(props) {
  return <AdminView {...props} actions={actions} />;
}

/* The page itself. `actions` are the server actions; a test preview can hand in others. */
export function AdminView({ gate = false, me, meName, data = null, loadError = false, site, actions }) {
  const root = useRef(null);

  /* Started a tick later so React's development double mount cancels the first start (as on the home page). */
  useEffect(() => {
    let stop = null;
    const id = setTimeout(() => {
      stop = startAdmin(root.current, { gate, me, meName, data, loadError, site, actions, endSession });
    }, 0);
    return () => {
      clearTimeout(id);
      stop?.();
      // the engine rebuilds the shell's insides; put it back for a clean start
      if (root.current) { root.current.innerHTML = SHELL; root.current.className = "pg-admin ad-page"; }
    };
  }, [gate, me, meName, data, loadError, site, actions]);

  return <div className="pg-admin ad-page" ref={root} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: SHELL }} />;
}
