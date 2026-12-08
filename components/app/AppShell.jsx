"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import AccountMenu from "@/components/site/AccountMenu";
import { signOut } from "@/components/site/signOut";
import { firstName } from "@/lib/cohorts/format";

/* The signed-in pages (Workshops, Your account): a slim top bar with the logo, the
   main links and your name; under 900px a menu button opens the same links
   (from the design's assets/app-menu.js). One toast for the page.
   `page` names the page's stylesheet scope; .pg-app carries the shared menu styles. */

const Toast = createContext(() => {});
export const useToast = () => useContext(Toast);

const NAV = [{ href: "/me/workshops", label: "Workshops", key: "workshops" }];

export default function AppShell({ page, viewer, current, className = "", after = null, children }) {
  const first = firstName(viewer?.name) || "You";
  const av = first.charAt(0).toUpperCase();
  const onAccount = current === "account";
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState({ text: "", on: false });
  const tb = useRef(null);
  const btn = useRef(null);
  const panel = useRef(null);
  const timer = useRef(0);

  const say = useCallback((text) => {
    setMsg({ text: "", on: false });
    setTimeout(() => setMsg({ text, on: true }), 20);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg((m) => ({ ...m, on: false })), 2800);
  }, []);

  useEffect(() => {
    if (!open) return;
    const hb = tb.current.getBoundingClientRect().bottom;
    panel.current.style.top = Math.round(Math.max(0, hb) + 8) + "px";
    panel.current.style.maxHeight = `calc(100dvh - ${Math.round(Math.max(0, hb) + 20)}px)`;
    panel.current.querySelector("a")?.focus({ preventScroll: true });
    const key = (e) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus({ preventScroll: true }); } };
    const down = (e) => { if (!panel.current?.contains(e.target) && !btn.current?.contains(e.target)) setOpen(false); };
    const resize = () => { if (innerWidth >= 900) setOpen(false); };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", down);
    addEventListener("resize", resize);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", down);
      removeEventListener("resize", resize);
    };
  }, [open]);

  return (
    <Toast.Provider value={say}>
      <div className={`pg-${page} pg-app ${className}`.trim()}>
        <a className="skip" href="#main">Skip to {current === "account" ? "your account" : "workshops"}</a>
        <header className="tb" ref={tb}>
          <div className="wrap">
            <Link className="lock" href="/" aria-label="Cohorts, home page">
              <svg viewBox="14 18 92 96" aria-hidden="true"><g transform="rotate(-4 60 88)"><path d="M34.2 82L25 108L52.6 82Z" fill="#2BD99F" stroke="#2BD99F" strokeWidth="7" strokeLinejoin="round" /><rect x="14" y="18" width="92" height="70" rx="30.8" fill="#2BD99F" /><g fill="#1E1A2E"><ellipse cx="46.2" cy="47.4" rx="4.2" ry="5.2" /><ellipse cx="73.8" cy="47.4" rx="4.2" ry="5.2" /></g></g></svg>
              <span className="lw">cohorts<small className="lby">by rockpaperscissors</small></span>
            </Link>
            <nav className="nav" aria-label="Main">
              {NAV.map((n) => (
                <Link key={n.key} href={n.href} {...(current === n.key ? { "aria-current": "page" } : {})}>{n.label}</Link>
              ))}
            </nav>
            {onAccount ? (
              <a className="me" href="/me/account" aria-current="page" hidden>
                <span>{first}</span><i className="av" aria-hidden="true">{av}</i>
              </a>
            ) : (
              <AccountMenu className="me" label={first}>
                <span>{first}</span>
                <i className="av" aria-hidden="true">{av}</i>
              </AccountMenu>
            )}
            <button ref={btn} type="button" className="am-btn" aria-expanded={open} aria-controls="am-panel" aria-label={open ? "Close menu" : "Menu"} onClick={() => setOpen((o) => !o)}>
              <svg className="am-bars" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg>
              <svg className="am-x" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>
        </header>
        <nav className={`am-panel${open ? " on" : ""}`} id="am-panel" aria-label="Main" ref={panel} onClick={(e) => e.target.closest("a") && setOpen(false)}>
          <ul>
            {NAV.map((n) => (
              <li key={n.key}><Link href={n.href} {...(current === n.key ? { "aria-current": "page" } : {})}>{n.label}</Link></li>
            ))}
          </ul>
          <Link className="am-acc" href="/me/account" {...(onAccount ? { "aria-current": "page" } : {})}>
            <i aria-hidden="true">{av}</i><span>Your account · {first}</span>
          </Link>
          <button className="am-out" type="button" onClick={() => signOut()}>Sign out</button>
        </nav>
        <main id="main" tabIndex={-1}><div className="wrap" id="app">{children}</div></main>
        {after}
        <p className={`toast${msg.on ? " on" : ""}`} role="status" aria-live="polite">{msg.text}</p>
      </div>
    </Toast.Provider>
  );
}
