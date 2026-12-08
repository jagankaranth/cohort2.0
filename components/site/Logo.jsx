"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";

/* The Cohorts lockup: Bubble + "cohorts" + "by rockpaperscissors".
   Bubble's eyes follow the pointer; hovering or focusing plays the next of
   twelve reactions (r0…r11, defined in each page's stylesheet). */

const REACTIONS = ["r0", "r1", "r2", "r3", "r4", "r5", "r6", "r7", "r8", "r9", "r10", "r11"];
const HEART =
  "M46.2 54 C39.4 49,38.8 43.4,42.5 42.2 C44.5 41.6,46 43,46.2 44.6 C46.4 43,47.9 41.6,49.9 42.2 C53.6 43.4,53 49,46.2 54Z";

export default function Logo({ href = "/", label = "Cohorts home", id = "logo", className = "lock" }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const le = el.querySelector(".le");
    let n = -1;
    const on = () => {
      if (reduce) return;
      n = (n + 1) % REACTIONS.length;
      el.classList.remove(...REACTIONS);
      void el.offsetWidth;
      el.classList.add(REACTIONS[n]);
    };
    const off = () => el.classList.remove(...REACTIONS);
    let raf = 0, mx = 0, my = 0;
    const move = (e) => {
      mx = e.clientX;
      my = e.clientY;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const svg = el.firstChild;
        if (!svg || !le) return;
        const r = svg.getBoundingClientRect();
        const dx = mx - (r.left + r.width / 2), dy = my - (r.top + r.height / 2);
        const d = Math.max(1, Math.hypot(dx, dy)), k = Math.min(1, d / 160);
        le.setAttribute("transform", `translate(${((dx / d) * 5.5 * k).toFixed(2)} ${((dy / d) * 4 * k).toFixed(2)})`);
      });
    };
    el.addEventListener("mouseenter", on);
    el.addEventListener("mouseleave", off);
    el.addEventListener("focus", on);
    el.addEventListener("blur", off);
    addEventListener("pointermove", move);
    return () => {
      el.removeEventListener("mouseenter", on);
      el.removeEventListener("mouseleave", off);
      el.removeEventListener("focus", on);
      el.removeEventListener("blur", off);
      removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <Link className={className} href={href} id={id} aria-label={label} ref={ref}>
      <svg viewBox="14 18 92 96" aria-hidden="true">
        <g className="lb">
          <g transform="rotate(-4 60 88)">
            <path className="lf ls tl" d="M34.2 82L25 108L52.6 82Z" strokeWidth="7" strokeLinejoin="round" />
            <rect className="lf" x="14" y="18" width="92" height="70" rx="30.8" />
            <g className="le">
              <ellipse className="eL" cx="46.2" cy="47.4" rx="4.2" ry="5.2" />
              <ellipse className="eR" cx="73.8" cy="47.4" rx="4.2" ry="5.2" />
            </g>
            <path className="lh" d="M40.6 50q5.6-7.6 11.2 0M68.2 50q5.6-7.6 11.2 0" />
            <ellipse className="lc" cx="38" cy="60" rx="6.5" ry="3.6" />
            <ellipse className="lc" cx="82" cy="60" rx="6.5" ry="3.6" />
            <path className="hh" d={HEART} />
            <path className="hh" transform="translate(27.6 0)" d={HEART} />
          </g>
        </g>
        <circle className="td" cx="100" cy="14" r="3.4" />
        <circle className="td" cx="110" cy="4" r="4.6" />
        <circle className="td" cx="123" cy="-9" r="6" />
      </svg>
      <span className="lw" aria-hidden="true">
        {"cohorts".split("").map((c, i) => (
          <span key={i} style={{ "--d": `${i * 0.04}s`, "--i": i }}>
            {c}
          </span>
        ))}
        <small className="lby">by rockpaperscissors</small>
      </span>
    </Link>
  );
}
