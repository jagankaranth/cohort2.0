"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "./signOut";

/* Phones (≤640px): the top bar's links fold into one "Menu" button with a knob.
   The menu is a TV that drops down from the top bar, switches on, and lists the
   places as channels. Picking one shows a burst of static, then goes there.
   Closing switches the picture off, then the set goes back up.
   Real menu underneath: aria-expanded, focus moves in, Tab stays inside,
   Escape / the button / a tap outside / scrolling closes it.
   Styles: styles/design/menus.css (pm-*). State classes go on <body>. */

const AR = (
  <svg className="pm-ar" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);
const OUT = (
  <svg className="pm-ar" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7 17L17 7M9 7h8v8" />
  </svg>
);
const SR = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };

export default function PhoneMenu({ viewer, whatsapp }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const btn = useRef(null);
  const panel = useRef(null);
  const scr = useRef(null);
  const tOff = useRef(0);
  const y0 = useRef(0);
  const path = usePathname();
  const router = useRouter();
  const reduce = useRef(false);

  const items = viewer
    ? [["Workshops", "/me/workshops"], ["Your account", "/me/account"]]
    : [["Workshops", "/workshops"], ["Log in", "/login"], ["Join the community", whatsapp, true]];

  useEffect(() => {
    setMounted(true);
    reduce.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    return () => {
      document.body.classList.remove("pm-open", "pm-off");
      clearTimeout(tOff.current);
    };
  }, []);

  const set = (on, back) => {
    setOpen((was) => {
      if (was === on) return was;
      clearTimeout(tOff.current);
      const b = document.body;
      y0.current = scrollY;
      if (on) {
        b.classList.remove("pm-off");
        b.classList.add("pm-open");
        setTimeout(() => panel.current?.querySelector("a,button")?.focus({ preventScroll: true }), 40);
      } else {
        if (reduce.current) b.classList.remove("pm-open");
        else {
          b.classList.add("pm-off");
          tOff.current = setTimeout(() => {
            b.classList.remove("pm-open");
            tOff.current = setTimeout(() => b.classList.remove("pm-off"), 520);
          }, 280);
        }
        if (back) btn.current?.focus();
      }
      return on;
    });
  };

  useEffect(() => {
    if (!open) return;
    const key = (e) => {
      if (e.key === "Escape") { e.preventDefault(); set(false, true); return; }
      if (e.key === "Tab") {
        const l = [btn.current, ...panel.current.querySelectorAll("a,button")];
        const i = l.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); l[l.length - 1].focus(); }
        else if (!e.shiftKey && i === l.length - 1) { e.preventDefault(); l[0].focus(); }
      }
    };
    const scroll = () => { if (Math.abs(scrollY - y0.current) > 40) set(false, false); };
    const resize = () => { if (innerWidth > 640) set(false, false); };
    document.addEventListener("keydown", key);
    addEventListener("scroll", scroll, { passive: true });
    addEventListener("resize", resize);
    return () => {
      document.removeEventListener("keydown", key);
      removeEventListener("scroll", scroll);
      removeEventListener("resize", resize);
    };
  }, [open]);

  const go = (e, href, external) => {
    if (external || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || reduce.current) {
      set(false, false);
      return;
    }
    e.preventDefault();
    const s = scr.current;
    s.classList.remove("pm-tune");
    void s.offsetWidth;
    s.classList.add("pm-tune");
    setTimeout(() => {
      document.body.classList.remove("pm-open", "pm-off");
      setOpen(false);
      router.push(href);
    }, 230);
  };

  const out = (e) => {
    if (reduce.current) return signOut();
    e.currentTarget.disabled = true;
    document.body.classList.add("pm-off");
    setTimeout(() => signOut(), 520);
  };

  const first = String(viewer?.name || "").trim().split(/\s+/)[0] || "you";

  return (
    <>
      <a
        href="#pm-panel"
        className="pm-btn"
        role="button"
        ref={btn}
        aria-expanded={open}
        aria-controls="pm-panel"
        onClick={(e) => { e.preventDefault(); set(!open, true); }}
        onKeyDown={(e) => { if (e.key === " ") { e.preventDefault(); set(!open, true); } }}
      >
        <span className="pm-bk" aria-hidden="true" />
        <span className="pm-l">{open ? "Close" : "Menu"}</span>
      </a>
      {mounted &&
        createPortal(
          <>
            <div className="pm-dim" onClick={() => set(false, false)} />
            <nav className="pm-panel" id="pm-panel" aria-label="Menu" ref={panel}>
              <div className="pm-tv">
                <div className="pm-bez">
                  <div className="pm-scr" ref={scr}>
                    <ol className="pm-ch">
                      {items.map(([label, href, ext]) => (
                        <li key={label}>
                          <a
                            href={href}
                            {...(ext ? { target: "_blank", rel: "noopener" } : {})}
                            {...(!ext && path === href ? { "aria-current": "page" } : {})}
                            onClick={(e) => go(e, href, ext)}
                          >
                            <b>{label}</b>
                            {ext ? OUT : AR}
                            {ext && <span style={SR}> (opens WhatsApp in a new tab)</span>}
                          </a>
                        </li>
                      ))}
                    </ol>
                    <i className="pm-glow" aria-hidden="true" />
                    <i className="pm-scan" aria-hidden="true" />
                  </div>
                </div>
              </div>
              {viewer && (
                <div className="pm-acct">
                  <p className="pm-who">
                    Signed in as <b>{first}</b>
                  </p>
                  <button className="pm-out" type="button" onClick={out}>
                    Sign out
                  </button>
                </div>
              )}
            </nav>
          </>,
          document.body
        )}
    </>
  );
}
