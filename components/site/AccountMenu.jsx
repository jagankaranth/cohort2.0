"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { signOut } from "./signOut";

/* Pressing your name and initial circle opens a small menu: Your account, Sign out.
   A disclosure: button with aria-expanded, focus moves to the first item, ↑ ↓ move,
   Escape / a tap outside / Tab past either end / scrolling closes it.
   Styles: styles/design/menus.css (acm-*). */

export default function AccountMenu({ className, children, accountHref = "/me/account", label = "" }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, right: 12 });
  const btn = useRef(null);
  const pop = useRef(null);
  const y0 = useRef(0);

  const close = (back) => {
    setOpen(false);
    if (back) btn.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (!open) return;
    const r = btn.current.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const w = pop.current?.offsetWidth || 208;
    let right = Math.max(12, vw - r.right);
    if (vw - right - w < 12) right = Math.max(12, vw - 12 - w);
    setPos({ top: Math.round(r.bottom + 8), right: Math.round(right) });
    y0.current = scrollY;
    requestAnimationFrame(() => pop.current?.querySelector(".acm-i")?.focus({ preventScroll: true }));

    const items = () => [...(pop.current?.querySelectorAll(".acm-i") || [])];
    const key = (e) => {
      const l = items();
      const i = l.indexOf(document.activeElement);
      if (e.key === "Escape") { e.preventDefault(); close(true); }
      else if (e.key === "ArrowDown") { e.preventDefault(); l[(i + 1) % l.length]?.focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); l[(i - 1 + l.length) % l.length]?.focus(); }
      else if (e.key === "Tab" && ((e.shiftKey && i === 0) || (!e.shiftKey && i === l.length - 1))) { e.preventDefault(); close(true); }
    };
    const down = (e) => {
      if (!pop.current?.contains(e.target) && !btn.current?.contains(e.target)) close(false);
    };
    const scroll = () => { if (Math.abs(scrollY - y0.current) > 30) close(false); };
    const resize = () => close(false);
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", down);
    addEventListener("scroll", scroll, { passive: true });
    addEventListener("resize", resize);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", down);
      removeEventListener("scroll", scroll);
      removeEventListener("resize", resize);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        ref={btn}
        className={`${className} acm-btn`}
        aria-expanded={open}
        aria-controls="acm-pop"
        aria-label={`Account menu${label ? ", " + label : ""}`}
        onClick={() => setOpen((o) => !o)}
      >
        {children}
        <svg className="acm-chev" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M3 4.5l3 3 3-3" />
        </svg>
      </button>
      {open &&
        createPortal(
          <div className="acm-pop" id="acm-pop" ref={pop} style={{ top: pos.top, right: pos.right }}>
            <Link className="acm-i" href={accountHref} onClick={() => close(false)}>
              Your account
            </Link>
            <button className="acm-i acm-out" type="button" onClick={() => signOut()}>
              Sign out
            </button>
          </div>,
          document.body
        )}
    </>
  );
}
