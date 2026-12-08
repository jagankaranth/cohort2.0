"use client";

import { useEffect } from "react";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* What every public page does once its sections are on screen (from the design's shell()):
   - the top bar takes the colour of the section under it (class "aft" + --barbg on the page)
   - each .sec eases in (class "in") when it scrolls into view
   - "Back to the top" scrolls up and focuses the logo
   - the footer's Bubble rises as the footer comes in, watches the pointer or the link
     you hover, blinks, and smiles at the end of the page
   `root` is the page wrapper (.pg-…), where the design put these classes on <body>.
   `deps` re-runs it when the page's sections change. */
export default function useShell(rootRef, deps = []) {
  useEffect(() => {
    const R = rootRef.current;
    if (!R) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const off = [];
    const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); off.push(() => t.removeEventListener(ev, fn, o)); };
    const observers = [];
    const timers = [];

    /* top bar colour */
    const secs = [...R.querySelectorAll(".sec")];
    const ft = R.querySelector("#ft");
    const upd = () => {
      const y = 44;
      let hit = null;
      for (const s of secs) {
        const r = s.getBoundingClientRect();
        if (r.top <= y && r.bottom > y) { hit = s; break; }
      }
      const t = hit || (ft && ft.getBoundingClientRect().top <= y ? ft : null);
      R.classList.toggle("aft", !!t);
      if (t) R.style.setProperty("--barbg", getComputedStyle(t).backgroundColor);
    };
    on(window, "scroll", upd, { passive: true });
    on(window, "resize", upd);
    upd();

    /* reveals */
    secs.forEach((sc) => {
      if (reduce || !("IntersectionObserver" in window)) { sc.classList.add("in"); return; }
      const io = new IntersectionObserver((es, o) => {
        if (es[0].isIntersecting) { sc.classList.add("in"); o.disconnect(); }
      }, { threshold: 0.08 });
      io.observe(sc);
      observers.push(io);
    });

    /* back to the top */
    const top = R.querySelector("#totop");
    if (top) on(top, "click", (e) => {
      e.preventDefault();
      scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      R.querySelector("#logo")?.focus({ preventScroll: true });
    });

    /* the footer's Bubble */
    const gb = R.querySelector("#gb");
    if (ft && gb) {
      const bd = gb.querySelector(".gbb"), lk = gb.querySelector(".gbl"), eyes = gb.querySelector(".gbe");
      const links = [...ft.querySelectorAll("a")];
      let vis = false, hov = null, ex = 0, ey = 0, lean = 0, idleT = 0, ix = 0, iy = 0, rise = 110, rv = 0, end = 30, bye = false, mx = -1, my = -1, mt = -1e9, raf = 0;
      on(window, "pointermove", (e) => { mx = e.clientX; my = e.clientY; mt = performance.now(); }, { passive: true });
      links.forEach((a) => {
        on(a, "mouseenter", () => { hov = a; });
        on(a, "focus", () => { hov = a; });
        on(a, "mouseleave", () => { hov = null; });
        on(a, "blur", () => { hov = null; });
      });
      const readEnd = () => { end = parseFloat(getComputedStyle(gb).getPropertyValue("--end")) || 30; };
      const prog = () => {
        const r = ft.getBoundingClientRect();
        R.classList.toggle("inft", r.top < 64 && r.bottom > 0);
        return clamp((innerHeight - r.top) / Math.min(r.height, innerHeight), 0, 1);
      };
      let smileT = 0;
      const smile = () => {
        gb.classList.remove("hop"); void gb.offsetWidth; gb.classList.add("yay", "hop");
        clearTimeout(smileT); smileT = setTimeout(() => gb.classList.remove("yay", "hop"), 1500);
      };
      const loop = (t) => {
        if (!vis) return;
        raf = requestAnimationFrame(loop);
        const q = prog(), e = 1 - Math.pow(1 - q, 3), want = 110 - (110 - end) * e;
        rv = (rv + (want - rise) * 0.07) * 0.8; rise += rv;
        gb.style.transform = `translateY(${rise.toFixed(2)}%)`;
        if (q > 0.985 && !bye) { bye = true; timers.push(setTimeout(smile, 250)); }
        if (q < 0.75) bye = false;
        const r = gb.getBoundingClientRect(), cx = r.left + r.width * 0.5, cy = r.top + r.height * 0.36;
        let X = mx, Y = my;
        if (hov) { const hr = hov.getBoundingClientRect(); X = hr.left + Math.min(hr.width, innerWidth * 0.4) * 0.7; Y = hr.top + hr.height / 2; }
        else if (t - mt > 3500) {
          if (t > idleT) { idleT = t + 1200 + Math.random() * 1800; const fr = ft.getBoundingClientRect(); ix = fr.left + Math.random() * fr.width * 0.6; iy = Math.max(0, fr.top) + Math.random() * innerHeight * 0.6; }
          X = ix; Y = iy;
        }
        const dx = X - cx, dy = Y - cy, d = Math.max(1, Math.hypot(dx, dy)), k = Math.min(1, d / 260);
        ex += ((dx / d) * 7.5 * k - ex) * 0.14; ey += ((dy / d) * 5.5 * k - ey) * 0.14;
        lk.setAttribute("transform", `translate(${ex.toFixed(2)} ${ey.toFixed(2)})`);
        const wl = hov ? clamp((dx / r.width) * 14, -8, 8) : clamp((dx / innerWidth) * 5, -3, 3);
        lean += (wl - lean) * 0.06; bd.style.transform = `rotate(${lean.toFixed(2)}deg)`;
      };
      let blinkT = 0;
      const blink = () => {
        if (vis && !gb.classList.contains("yay")) { eyes.classList.add("bk"); timers.push(setTimeout(() => eyes.classList.remove("bk"), 110)); }
        blinkT = setTimeout(blink, 2400 + Math.random() * 3200);
      };
      readEnd();
      if (reduce) {
        gb.style.transform = `translateY(${end}%)`;
        ft.classList.add("in");
        on(window, "scroll", prog, { passive: true });
        prog();
      } else {
        blinkT = setTimeout(blink, 2500);
        on(gb, "click", smile);
        if (top) on(top, "click", smile);
      }
      const io = new IntersectionObserver((es) => {
        const was = vis;
        vis = es[0].isIntersecting;
        if (!vis) { R.classList.remove("inft"); return; }
        if (es[0].intersectionRatio > 0.2 || es[0].boundingClientRect.top < innerHeight * 0.75) ft.classList.add("in");
        if (!was && !reduce) raf = requestAnimationFrame(loop);
      }, { threshold: [0, 0.2, 0.4] });
      io.observe(ft);
      observers.push(io);
      on(window, "resize", readEnd);
      off.push(() => { cancelAnimationFrame(raf); clearTimeout(blinkT); clearTimeout(smileT); vis = false; });
    }

    /* a link to a section on this page lands below the top bar */
    if (location.hash) {
      const tg = document.getElementById(location.hash.slice(1));
      if (tg) requestAnimationFrame(() => tg.scrollIntoView());
    }

    return () => {
      off.forEach((f) => f());
      observers.forEach((o) => o.disconnect());
      timers.forEach(clearTimeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
