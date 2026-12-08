"use client";

import { useEffect, useRef } from "react";
import SitePage from "@/components/site/SitePage";

/* terms.html and privacy.html: the same page, different wording.
   The wording is fixed text (components/legal/<page>.js), so it goes in as HTML.
   Two small scripts from the design run here:
   - each pen circle (.ma-o) measures its line on screen (--ln) so it draws all the way round
   - each clause and the short version draw their marks in (.ma-in) as they come on screen */
export default function LegalPage({ page, html, viewer, whatsapp }) {
  const body = useRef(null);

  useEffect(() => {
    const R = body.current;
    if (!R) return;
    const measure = () => {
      R.querySelectorAll(".ma-o svg").forEach((sv) => {
        const p = sv.querySelector("path"), r = sv.getBoundingClientRect(), vb = sv.viewBox.baseVal;
        if (!p || !r.width) return;
        const sx = r.width / vb.width, sy = r.height / vb.height, L = p.getTotalLength();
        let a = p.getPointAtLength(0), t = 0;
        for (let i = 1; i <= 120; i++) {
          const b = p.getPointAtLength((L * i) / 120);
          t += Math.hypot((b.x - a.x) * sx, (b.y - a.y) * sy);
          a = b;
        }
        sv.style.setProperty("--ln", Math.ceil(t + 6) + "px");
      });
    };
    measure();
    addEventListener("resize", measure);
    document.fonts?.ready.then(measure);

    const els = [...R.querySelectorAll(".ma-cl,.ma-short")];
    let io = null;
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      els.forEach((e) => e.classList.add("ma-in"));
    } else {
      io = new IntersectionObserver((es) => {
        es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("ma-in"); io.unobserve(e.target); } });
      }, { rootMargin: "0px 0px -22% 0px" });
      els.forEach((e) => io.observe(e));
    }
    return () => { removeEventListener("resize", measure); io?.disconnect(); };
  }, []);

  return (
    <SitePage page={page} viewer={viewer} whatsapp={whatsapp}>
      <div ref={body} style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: html }} />
    </SitePage>
  );
}
