/* The home page's motion, ported from the script at the end of Cohorts/website/index.html.
   startHome(root, opts) runs it inside the page wrapper (.pg-home) and returns a stop()
   that removes every listener, timer, tween and the smooth scroller, so leaving the page
   by a client-side link leaves nothing running.

   What changed from the design's script:
   - the page-level classes (mn, dk, aft, lgo, …) go on the wrapper, not on <body>
   - the logo is the shared React <Logo>; here it only scrolls to the top when clicked
   - the buttons, links and Up next are rendered by the server, not written in here
   - the people section's photos come from /c/teachers/stamps/
   ?t=<story time> and ?y=<section id>&o=<screens> still hold the page still for checking layouts. */

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { PEOPLE_CSS } from "./markup";

const COL = { ink: "#1E1A2E", cream: "#FFF7EC", sand: "#F6EBDA", mint: "#2BD99F", tom: "#FF5A36", grape: "#6B4FF5", sun: "#FFC83D", lilac: "#B9AAFF" };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function bubSVG(k) {
  const f = COL[k], e = k === "grape" || k === "tom" || k === "ink" ? COL.cream : COL.ink;
  return `<svg viewBox="6 8 110 106" aria-hidden="true"><g transform="rotate(-4 60 88)"><path d="M34.2 82L25 108L52.6 82Z" fill="${f}" stroke="${f}" stroke-width="7" stroke-linejoin="round"/><rect x="14" y="18" width="92" height="70" rx="30.8" fill="${f}"/><g class="eyes" fill="${e}"><ellipse cx="46.2" cy="47.4" rx="4.2" ry="5.2"/><ellipse cx="73.8" cy="47.4" rx="4.2" ry="5.2"/></g></g></svg>`;
}

/* Everyone at rockpaperscissors, for the giant stamp. */
const PEOPLE = [
  { n: "Vivin Richard", role: "Principal Designer and Manager", k: "vivin" },
  { n: "Vineet Chopdekar", role: "Principal Designer", k: "vineet" },
  { n: "Rajashree", role: "Creative Head", k: "rajashree" },
  { n: "Vishal Kumar", role: "Design Craft Lead", k: "vishal" },
  { n: "Nikhil Gadkar", role: "Design Craft Lead", k: "nikhil" },
  { n: "Jagan", role: "Associate, Operations & Design", k: "jagan", fit: 1 },
  { n: "Ankit", role: "Associate Project Manager", k: "ankit" },
  { n: "Avni", role: "Associate HR", k: "avni" },
  { n: "Aakarsh", role: "Design Associate", k: "aakarsh" },
  { n: "Akhil", role: "Associate UI/UX Designer", k: "akhil" },
  { n: "Harshitha", role: "Design Associate", k: "harshitha" },
  { n: "Sunayana", role: "Design Associate", k: "sunayana" },
  { n: "Rishi", role: "Design Associate", k: "rishi" },
  { n: "Dheena", role: "Forward Deployed Designer", k: "dheena" },
  { n: "Rahul", role: "Developer Intern", k: "rahul" },
];

export function startHome(root, { whatsapp, said }) {
  const D = document;
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const QP = new URLSearchParams(location.search);
  const DBG = QP.has("t") || QP.has("y");
  if (DBG) D.documentElement.classList.add("still");

  /* ---------- bookkeeping, so stop() can undo everything ---------- */
  const offs = [];
  let alive = true;
  const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); offs.push(() => t.removeEventListener(ev, fn, o)); };
  const later = (fn, ms) => { const id = setTimeout(() => alive && fn(), ms); offs.push(() => clearTimeout(id)); return id; };
  const every = (fn, ms) => { const id = setInterval(fn, ms); offs.push(() => clearInterval(id)); };
  const tick = (fn) => { gsap.ticker.add(fn); offs.push(() => gsap.ticker.remove(fn)); };
  const observe = (io) => { offs.push(() => io.disconnect()); return io; };
  const raf = (fn) => requestAnimationFrame((t) => alive && fn(t));

  const $ = (s, c) => (c || root).querySelector(s);
  const $$ = (s, c) => [...(c || root).querySelectorAll(s)];
  const B = root.classList;

  gsap.registerPlugin(ScrollTrigger);
  let lenis = null;
  const ctx = gsap.context(() => {}, root);

  /* ---------- static content ---------- */
  $$("[data-bub]").forEach((el) => { el.innerHTML = bubSVG(el.getAttribute("data-bub")); });
  $$("[data-look]").forEach((el) => {
    const v = el.getAttribute("data-look").split(","), g = $(".eyes", el);
    if (g) g.setAttribute("transform", `translate(${v[0]} ${v[1]})`);
  });
  (() => {
    const c = D.createElement("canvas");
    c.width = c.height = 120;
    const x = c.getContext("2d"), d = x.createImageData(120, 120);
    for (let p = 0; p < d.data.length; p += 4) { const v = (Math.random() * 255) | 0; d.data[p] = d.data[p + 1] = d.data[p + 2] = v; d.data[p + 3] = 255; }
    x.putImageData(d, 0, 0);
    D.documentElement.style.setProperty("--noise", `url(${c.toDataURL()})`);
    offs.push(() => D.documentElement.style.removeProperty("--noise"));
  })();
  function split(el) {
    [...el.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const f = D.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((w) => {
          if (!w) return;
          if (/^\s+$/.test(w)) { f.appendChild(D.createTextNode(" ")); return; }
          const s = D.createElement("span");
          s.className = "wd";
          w.split("").forEach((c) => { const k = D.createElement("span"); k.className = "ch"; k.textContent = c; s.appendChild(k); });
          f.appendChild(s);
        });
        el.replaceChild(f, n);
      } else if (n.nodeType === 1 && n.tagName !== "BR") split(n);
    });
  }
  /* the markup is built once; React's development mode starts the page twice */
  const built = root.dataset.built === "1";
  root.dataset.built = "1";
  if (!built) $$("[data-split]").forEach((el) => { el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ")); split(el); });

  const stage = $("#stage"), exp = $("main.exp"), tv = $("#tv"), pic = $("#pic"), scs = $$(".sc", pic), stat = $("#static"), trk = $("#trk"),
    osd = $("#osd"), read = $("#read"), k2 = $("#k2"), s5 = $("#s5"), s6 = $("#s6"), rows = $$("#rows li");

  /* the questions that fly out of the TV */
  const QS = ["Can you show that step again?", "How do I get shortlisted?", "Is my portfolio good enough?", "How do you use AI at work?", "What would you do differently?"];
  const QC = ["", "--c:#FFC83D", "--c:#2BD99F", "", "--c:#6B4FF5;--t:#FFF7EC"];
  if (!built) QS.forEach((t, i) => { const q = D.createElement("p"); q.className = "q" + (i > 2 ? " xm" : ""); q.textContent = t; if (QC[i]) q.setAttribute("style", QC[i]); $("#qs").appendChild(q); });
  /* the wall of TVs: each face takes the Bubble colour the brand book gives for its screen colour */
  const MT = [["tom", "sun", "ink"], ["cream", "grape", "cream"], ["grape", "cream", "mint"], ["cream", "tom", "cream"], ["tom", "sun", "ink"], ["grape", "cream", "mint"], ["sun", "grape", "cream"], ["tom", "cream", "mint"]];
  if (!built) MT.forEach((m) => {
    const t = D.createElement("div");
    t.className = "mtv";
    t.style.setProperty("--cab", `var(--${m[0]})`);
    t.innerHTML = `<div class="ant"><i></i><i></i></div><div class="feet"><i></i><i></i></div><div class="cab"></div><div class="panel"><div class="dial"><div class="knob"></div></div><div class="dial d2"><div class="knob k2"></div></div><div class="grille"><i></i><i></i><i></i><i></i></div></div><div class="bez"></div><div class="pic" style="background:var(--${m[1]})"><span class="face">${bubSVG(m[2])}</span><div class="scan"></div></div>`;
    $("#wall").appendChild(t);
  });
  /* the goodbye crowd: one Bubble for each person in the room */
  const CB = [[1, 13, "tom", -6], [10, 10, "cream", 5], [19, 14, "grape", -3], [31, 11, "mint", 7], [41, 13, "cream", -5], [52, 10, "tom", 4], [61, 14, "mint", -4], [73, 11, "grape", 6], [82, 13, "cream", -7], [92, 10, "tom", 3]];
  if (!built) CB.forEach((c, i) => {
    const b = D.createElement("span");
    b.className = "cb";
    b.style.cssText = `--x:${c[0]};--xm:${(i % 2 ? 0 : ((i / 2) / 4) * 92).toFixed(1)};--s:clamp(46px,min(${(c[1] * 0.58).toFixed(1)}vw,${(c[1] * 0.95).toFixed(1)}svh),120px);--r:${c[3]}deg;--dl:${i * 0.21}s`;
    b.innerHTML = bubSVG(c[2]);
    $("#crowd").appendChild(b);
  });

  /* ---------- geometry ---------- */
  let G = {};
  const row0 = $(".s0 .row");
  /* is this an upright screen? (phones held upright, tablets held upright) */
  const upright = (W, H) => (W < 860 && H > W * 0.9) || (W < 1100 && H > W * 1.1);
  function cab(n) {
    const L = G.L;
    if (G.pt) switch (n) {
      case "z": return [0.5, L.z.cy, L.z.k, 0];
      case "free": return [0.5, L.free.cy, L.free.k, -2];
      case "live": return [0.5, L.live.cy, L.live.k, 2];
      case "us": return [0.5, L.us.cy, L.us.k, 0];
      default: return [0.5, L.who.cy, L.who.k, 2];
    }
    switch (n) {
      case "z": return [0.5, 0.56, G.k0, 0];
      case "free": return [0.27, 0.55, G.k0, -5];
      case "live": return [0.73, 0.55, G.k0, 4];
      case "on": return [0.5, 0.59, G.k0 * 0.62, 0];
      case "us": return [G.wc[0], G.wc[1], G.kw, 0];
      case "who": return [0.27, 0.55, G.k0, 4];
      case "how": return [0.73, 0.55, G.k0, -4];
      default: return [0.5, 0.56, G.k0, 0];
    }
  }
  /* cab() gives the middle of the whole cabinet; ox and oy are how far the picture's middle is from that */
  function P(n) { const c = cab(n); return { x: c[0] * G.W - G.W / 2 - G.ox * c[2], y: c[1] * G.H - G.H / 2 - G.oy * c[2], k: c[2], r: c[3] }; }
  function layout() {
    const W = stage.clientWidth, H = stage.clientHeight, pt = upright(W, H);
    stage.classList.toggle("pt", pt);
    if (pt) layoutUp(W, H);
    else {
      const u0 = H / 100, PW = Math.max(W, H * 1.15), TW = Math.min(PW, H * 1.3), cw = TW + 52 * u0;
      G = { W, H, pt: false, u: u0, PW, TW, SH: H, ox: 18 * u0, oy: 0 };
      G.k0 = Math.min((0.5 * W) / cw, (0.6 * H) / (124 * u0));
      G.kw = Math.min((0.55 * W) / (3 * TW + 188 * u0), (0.68 * H) / (458 * u0));
      G.wc = [0.7, 0.55];
      G.dx = (TW + 68 * u0) * G.kw;
      G.dy = 168 * u0 * G.kw;
      const lv = cab("live");
      G.q0 = { x: lv[0] * W - 18 * u0 * lv[2], y: lv[1] * H };
      G.qt = [[0.15, 0.17, -5], [0.43, 0.115, 4], [0.13, 0.82, 3], [0.37, 0.9, -4], [0.4, 0.215, 3]];
    }
    const u = G.u, kw = G.kw;
    let n = 0;
    stage.style.setProperty("--u", u + "px");
    stage.style.setProperty("--pw", G.PW + "px");
    [["z", 1], ["free", 2], ["live", 4], ["us", 5], ["who", 6], ["how", 7]].forEach((x) => {
      const c = cab(x[0]), b = $(".b" + x[1]);
      b.style.setProperty("--cx", c[0] * 100 + "%");
      b.style.setProperty("--cy", c[1] * 100 + "%");
    });
    stage.style.setProperty("--mu", u * kw + "px");
    stage.style.setProperty("--mw", G.TW * kw + "px");
    stage.style.setProperty("--mh", G.SH * kw + "px");
    const ms = $$(".mtv");
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      if (!i && !j) continue;
      const t = ms[n++];
      t.style.left = G.wc[0] * W + i * G.dx - G.ox * kw - (G.TW * kw) / 2 + "px";
      t.style.top = G.wc[1] * H + j * G.dy - G.oy * kw - (G.SH * kw) / 2 + "px";
    }
    gsap.set($$(".w1,.w2,.w4,.w5,.w6"), { yPercent: pt ? 0 : -50 });
    gsap.set($$(".wm"), { yPercent: pt ? 0 : -54 });
    gsap.set($$(".q"), { xPercent: -50, yPercent: -50 });
  }
  /* upright screens: the picture is as wide as the screen and 4/5 as tall, the controls sit under it, and the words go below the TV.
     Each channel measures its own words and gives the TV the room that is left, so nothing is cropped on short phones and nothing floats on tall ones. */
  function layoutUp(W, H) {
    const u = Math.min(W / 90, 11), SH = Math.round(W * 0.8), CW = W + 16.4 * u, CH = SH + 42.4 * u, kmax = (0.9 * W) / CW,
      gap = clamp(0.032 * H, 16, 40), bot = clamp(0.05 * H, 22, 70), L = {};
    let ty = clamp(0.085 * H, 52, 120);
    /* the TVs always start below the top bar (its bottom edge plus 16px), so on short phone screens they never run under the logo */
    const bar = $(".bar");
    if (bar) ty = Math.max(ty, bar.offsetTop + bar.offsetHeight + 16);
    G = { W, H, pt: true, u, PW: W, TW: W, SH, ox: 1.2 * u, oy: 14.2 * u, L };
    stage.style.setProperty("--rh", row0.offsetHeight + "px");
    /* the hero is one group: Bubble and headline, 22px of air, the words and the buttons */
    (() => {
      const hb = $(".s0 .hostb"), h1 = $(".s0 h1"), hh = h1.offsetTop + h1.offsetHeight - hb.offsetTop, rh = row0.offsetHeight,
        hg = Math.round(22 - 0.12 * parseFloat(getComputedStyle(h1).fontSize)), g = hh + hg + rh;
      let top = Math.max(72, H * (W > 640 ? 0.51 : 0.54) - g / 2);
      const rb = Math.max(40, H - top - g);
      top = H - rb - g;
      stage.style.setProperty("--ht", Math.round(top) + "px");
      stage.style.setProperty("--hb", Math.round(H - top - hh) + "px");
      stage.style.setProperty("--hh", Math.round(hh) + "px");
      stage.style.setProperty("--hg", hg + "px");
    })();
    /* a block of height k*bh, then `band`, then the words `sel`; centred a little above the middle when there is room to spare */
    function fit(name, sel, bh, band, cap, kcap) {
      const th = $(sel).offsetHeight, k = Math.max(0.08, Math.min((H - ty - bot - gap - band - th) / bh, kcap, (cap * H) / bh)),
        tot = k * bh + band + gap + th, top = ty + Math.max(0, (H - ty - bot - tot) * 0.42);
      stage.style.setProperty("--y" + sel.slice(2), Math.round(top + k * bh + band + gap) + "px");
      return (L[name] = { k, top, bot: top + k * bh, cy: (top + (k * bh) / 2) / H });
    }
    const qs = $$(".q"), qh = qs[0].offsetHeight || 38, wide = W > 640, band = H < 620 ? 0 : qh * (wide ? 1.7 : 1.5) + 12;
    fit("free", ".w1", CH, 0, 0.54, kmax);
    const lv = fit("live", ".w2", CH, band, 0.5, kmax);
    fit("who", ".w5", CH, 0, 0.5, kmax);
    /* the wall: nine TVs, three across */
    const gx = 7 * u, GW = 3 * CW + 2 * gx, GH = 3 * CH + 2 * gx, us = fit("us", ".w4", GH, 0, 0.56, (W > 640 ? 0.94 * W : W - 44) / GW);
    G.kw = us.k;
    G.wc = [0.5, us.cy];
    G.dx = (CW + gx) * us.k;
    G.dy = (CH + gx) * us.k;
    /* pulled back: the TV, then the wordmark, then one line */
    const kz = Math.min(kmax, (0.52 * H) / CH), wmh = 0.216 * W, w0h = $(".w0").offsetHeight, tot = kz * CH + gap * 0.6 + wmh + gap * 0.7 + w0h,
      top = Math.max(ty * 0.7, (H - tot) * 0.5);
    L.z = { k: kz, cy: (top + (kz * CH) / 2) / H };
    stage.style.setProperty("--wmy", Math.round(top + kz * CH + gap * 0.6) + "px");
    stage.style.setProperty("--y0", Math.round(top + kz * CH + gap * 0.6 + wmh + gap * 0.7) + "px");
    /* the questions come out of the bottom of the TV and stop in the gap above the headline */
    G.q0 = { x: W / 2, y: lv.cy * H };
    const b = lv.bot;
    G.qt = wide
      ? [[0.3, (b + 2) / H, -3], [0.71, (b + qh * 0.55 + 4) / H, 2], [0.43, (b + qh * 1.2 + 10) / H, -1.5], [0.5, 0.6, 0], [0.5, 0.6, 0]]
      : [[0.4, (b + 3) / H, -2.5], [0.6, (b + qh + 9) / H, 2], [0.5, 0.6, 0], [0.5, 0.6, 0], [0.5, 0.6, 0]];
  }
  layout();

  /* ---------- channel switching ---------- */
  const TH = [1.75, 3.35, 5.15, 6.95], SUB = { 4: [8.1, 9.1] };
  let cur = 0, sub = 0, stT = 0, eyeList = null;
  function setState(i, s) {
    const chg = i !== cur;
    cur = i; sub = s;
    s5.setAttribute("data-s", i === 4 ? s : 0);
    s6.setAttribute("data-s", i === 5 ? s : 0);
    rows.forEach((r, j) => r.classList.toggle("on", i === 4 && j === s));
    if (chg) {
      B.toggle("mn", i === 0 || i === 3); B.toggle("dk", i === 6); B.toggle("sn", i === 1 || i === 4);
      B.toggle("tmt", i === 2); B.toggle("wall", i === 3); B.toggle("hn", i === 0 || i === 6);
      read.textContent = osd.textContent = "CH " + (i === 6 ? 5 : i);
      scs.forEach((x, j) => x.classList.toggle("on", j === i));
      osd.classList.remove("show");
      if (i > 0 && i < 6) { void osd.offsetWidth; osd.classList.add("show"); }
      eyeList = null;
    }
    if (!REDUCE && !DBG) {
      stat.style.opacity = 1;
      pic.classList.add("roll");
      clearTimeout(stT);
      stT = later(() => { stat.style.opacity = 0; pic.classList.remove("roll"); }, chg ? 240 : 150);
    }
  }

  /* ---------- the scroll timeline ---------- */
  if (!REDUCE && !DBG) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    tick((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  let tl, t2y, fitTV;
  const SHP = { v: 0 };
  let tvW = 0, tvH = 0, snapping = false;
  ctx.add(() => {
    gsap.set(tv, { x: 0, y: 0, scale: 1, rotation: 0 });
    gsap.set(row0, { "--pr": 0 });
    gsap.set("#scan", { opacity: 0.28 });
    tl = gsap.timeline({ defaults: { ease: "power2.inOut" }, scrollTrigger: { trigger: exp, start: "top top", end: "bottom bottom", scrub: REDUCE || DBG ? true : 0.7, invalidateOnRefresh: true } });
    const f = (n, p) => () => P(n)[p];
    const move = (n, t, d) => tl.to(tv, { x: f(n, "x"), y: f(n, "y"), scale: f(n, "k"), rotation: f(n, "r"), duration: d || 0.9 }, t);
    const wipe = (i, t) => tl.fromTo(".b" + i, { "--c": 0 }, { "--c": 1, duration: 0.95, ease: "power1.in" }, t);
    const wIn = (s, t) => tl.set(s, { autoAlpha: 1 }, t)
      .fromTo(s + " .ch", { yPercent: 118 }, { yPercent: 0, duration: 0.5, stagger: 0.05, ease: "power3.out" }, t)
      .fromTo(s + " .fx", { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.08, ease: "power2.out" }, t + 0.2);
    const wOut = (s, t) => tl.to(s, { autoAlpha: 0, y: -34, duration: 0.35, ease: "power2.in" }, t);
    const knob = (n, t) => tl.to("#k1", { rotation: n * 60, duration: 0.3, ease: "back.out(2.4)" }, t);

    /* 0 · pull out of the picture; on upright screens the picture also changes shape, from the whole screen to the TV's picture */
    tl.fromTo(SHP, { v: 0 }, { v: () => (G.pt ? 1 : 0), duration: 1.25 }, 0);
    tl.fromTo(tv, { x: 0, y: 0, rotation: 0, scale: () => (G.pt ? 1 : G.PW / G.TW) }, { x: f("z", "x"), y: f("z", "y"), scale: f("z", "k"), duration: 1.25 }, 0)
      .to(row0, { "--pr": 5, duration: 1.25 }, 0)
      .to("#scan", { opacity: 1, duration: 1.2 }, 0)
      .fromTo(".wm", { scale: 1.5, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1, ease: "power2.out" }, 0.3)
      .fromTo(".w0", { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: "power2.out" }, 1.0);
    /* 1 · recorded */
    wOut(".w0", 1.6); tl.to(".wm", { autoAlpha: 0, scale: 0.92, duration: 0.5 }, 1.6); wipe(1, 1.6); move("free", 1.6); knob(1, 1.75); wIn(".w1", 2.05);
    /* 2 · live */
    wOut(".w1", 3.2); wipe(2, 3.2); move("live", 3.2); knob(2, 3.35); wIn(".w2", 3.7);
    tl.fromTo(".q", { x: () => G.q0.x, y: () => G.q0.y, scale: 0.1, autoAlpha: 0, rotation: 0 },
      { x: (i) => G.qt[i][0] * G.W, y: (i) => G.qt[i][1] * G.H, rotation: (i) => G.qt[i][2], scale: 1, autoAlpha: 1, duration: 0.55, stagger: 0.12, ease: "power2.out" }, 3.75)
      .to(".q", { autoAlpha: 0, scale: 0.6, duration: 0.3, stagger: 0.03, ease: "power2.in" }, 5.0);
    /* 3 · all of us */
    wOut(".w2", 5.0); wipe(4, 5.0); move("us", 5.0); knob(3, 5.15);
    tl.fromTo(".mtv", { scale: 0 }, { scale: 1, duration: 0.4, stagger: { each: 0.07, from: "center" }, ease: "back.out(1.8)" }, 5.5);
    wIn(".w4", 5.6);
    /* 4 · who it's for */
    wOut(".w4", 6.8); tl.to(".mtv", { scale: 0, duration: 0.3, stagger: { each: 0.04, from: "edges" }, ease: "back.in(1.6)" }, 6.8);
    wipe(5, 6.8); move("who", 6.8); knob(4, 6.95);
    tl.set(".w5", { autoAlpha: 1 }, 7.25)
      .fromTo(".w5 .ch", { yPercent: 118 }, { yPercent: 0, duration: 0.45, stagger: { amount: 0.25 }, ease: "power3.out" }, 7.25)
      .fromTo(".w5 .fx", { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: "power2.out" }, 7.45);
    /* the story ends on "who it's for"; the page then scrolls on to How do I join */
    tl.to({}, { duration: 0.5 }, 10.1);
  });

  /* who has several steps: when scrolling stops between two of them, settle on the nearest one */
  const SNAP = [[7.25, 10.1, [7.65, 8.6, 9.6]]];
  let snT = 0;
  t2y = (T) => { const st = tl.scrollTrigger; return st.start + (T / tl.duration()) * (st.end - st.start); };
  function trySnap() {
    if (snapping || !lenis) return;
    const st = tl.scrollTrigger, T = ((lenis.scroll - st.start) / (st.end - st.start)) * tl.duration();
    SNAP.forEach((r) => {
      if (T <= r[0] || T >= r[1]) return;
      const best = r[2].reduce((a, b) => (Math.abs(b - T) < Math.abs(a - T) ? b : a));
      if (Math.abs(best - T) > 0.04) {
        snapping = true;
        lenis.scrollTo(t2y(best), { duration: 0.7, onComplete: () => { snapping = false; } });
        later(() => { snapping = false; }, 900);
      }
    });
  }
  if (lenis) lenis.on("scroll", () => { if (snapping) return; clearTimeout(snT); snT = later(trySnap, 180); });
  /* the top bar hides while you scroll down and comes back when you scroll up */
  (() => {
    let ly = scrollY, acc = 0;
    on(window, "scroll", () => {
      const y = scrollY, d = y - ly;
      ly = y;
      if (y < 80) { B.remove("nvh"); acc = 0; return; }
      if (snapping || !d) return;
      if (d > 0 !== acc > 0) acc = 0;
      acc += d;
      if (acc > 24) B.add("nvh");
      else if (acc < -24) B.remove("nvh");
    }, { passive: true });
  })();
  /* the set keeps the TV's own width on every screen; pulling out is only a transform */
  fitTV = () => {
    const w = Math.round(G.TW), v = G.pt ? SHP.v : 0, h = Math.round((G.H + (G.SH - G.H) * v) * 2) / 2;
    if (h !== tvH) {
      tvH = h;
      tv.style.height = G.pt ? h + "px" : "";
      tv.style.top = G.pt ? (G.H - h) / 2 + "px" : "";
      pic.style.setProperty("--sv", v.toFixed(3));
      row0.style.visibility = v > 0.34 ? "hidden" : "";
    }
    if (w === tvW) return;
    tvW = w;
    tv.style.width = w + "px";
    tv.style.marginLeft = -w / 2 + "px";
    pic.style.setProperty("--hs", Math.min(1, w / G.W).toFixed(4));
  };
  fitTV();
  tick(fitTV);
  /* GSAP 3.15 (the design ran 3.12) undoes a tween's starting values when a refresh rebuilds
     the timeline, and the TV wall only shrinks when its tween (at 5.5) is reached. Until then
     it would show full size behind the first channels, so it is shrunk again after each refresh. */
  const hideWall = () => { if (tl.time() < 5.5) gsap.set($$(".mtv"), { scale: 0 }); };
  const onRefresh = () => { tvW = 0; tvH = 0; fitTV(); hideWall(); };
  hideWall();
  ScrollTrigger.addEventListener("refresh", onRefresh);
  ScrollTrigger.addEventListener("refreshInit", layout);
  offs.push(() => { ScrollTrigger.removeEventListener("refresh", onRefresh); ScrollTrigger.removeEventListener("refreshInit", layout); });
  tl.eventCallback("onUpdate", () => {
    const t = tl.time();
    let i = 0, s = 0;
    B.toggle("tvz", t >= 0.55 && t < 1.6);
    while (i < TH.length && t >= TH[i]) i++;
    if (SUB[i]) while (s < SUB[i].length && t >= SUB[i][s]) s++;
    if (i !== cur || s !== sub) setState(i, s);
    k2.style.setProperty("--wr", (tl.progress() * 270 - 135).toFixed(1) + "deg");
  });

  /* scroll speed shakes the picture */
  let vel = 0, shown = 0;
  tick(() => {
    const st = tl.scrollTrigger, v = st ? clamp(st.getVelocity() / 2600, -1, 1) : 0;
    vel += (v - vel) * 0.12;
    if (Math.abs(vel) < 0.003) vel = 0;
    if (vel === shown) return;
    shown = vel;
    trk.style.opacity = REDUCE ? 0 : Math.min(0.75, Math.abs(vel) * 1.4).toFixed(2);
  });

  const toTop = (e) => {
    e.preventDefault();
    if (lenis) lenis.scrollTo(0, { duration: 2 });
    else scrollTo({ top: 0, behavior: REDUCE ? "auto" : "smooth" });
  };
  const totop = $("#totop");
  if (totop) on(totop, "click", toTop);
  const lock = $(".bar .lock");
  if (lock) on(lock, "click", toTop);

  /* footer: the Bubble rises as the footer scrolls in, watches the pointer, looks at the link you hover, and smiles when you reach the end */
  (() => {
    const f = $("#ft"), gb = $("#gb");
    if (!f || !gb) return;
    const bd = $(".gbb", gb), lk = $(".gbl", gb), eyes = $(".gbe", gb), links = $$("#ft a");
    let vis = false, hov = null, ex = 0, ey = 0, lean = 0, idleT = 0, ix = 0, iy = 0, rise = 110, rv = 0, end = 0.5, bye = false, mx = -1, my = -1, mt = -1e9, smT = 0;
    on(window, "pointermove", (e) => { mx = e.clientX; my = e.clientY; mt = performance.now(); }, { passive: true });
    links.forEach((a) => {
      on(a, "mouseenter", () => { hov = a; }); on(a, "focus", () => { hov = a; });
      on(a, "mouseleave", () => { hov = null; }); on(a, "blur", () => { hov = null; });
    });
    const readEnd = () => { end = parseFloat(getComputedStyle(gb).getPropertyValue("--end")) || 30; };
    const prog = () => {
      const r = f.getBoundingClientRect();
      B.toggle("inft", r.top <= 44 && r.bottom > 0);
      return clamp((innerHeight - r.top) / Math.min(r.height, innerHeight), 0, 1);
    };
    const smile = () => {
      gb.classList.remove("hop"); void gb.offsetWidth; gb.classList.add("yay", "hop");
      clearTimeout(smT); smT = later(() => gb.classList.remove("yay", "hop"), 1500);
    };
    function loop(t) {
      if (!vis || !alive) return;
      raf(loop);
      const q = prog(), e = 1 - Math.pow(1 - q, 3), want = 110 - (110 - end) * e;
      rv = (rv + (want - rise) * 0.07) * 0.8; rise += rv;
      gb.style.transform = `translateY(${rise.toFixed(2)}%)`;
      if (q > 0.985 && !bye) { bye = true; later(smile, 250); }
      if (q < 0.75) bye = false;
      const r = gb.getBoundingClientRect(), cx = r.left + r.width * 0.5, cy = r.top + r.height * 0.36;
      let X = mx, Y = my;
      if (hov) { const hr = hov.getBoundingClientRect(); X = hr.left + Math.min(hr.width, innerWidth * 0.4) * 0.7; Y = hr.top + hr.height / 2; }
      else if (t - mt > 3500) {
        if (t > idleT) { idleT = t + 1200 + Math.random() * 1800; const fr = f.getBoundingClientRect(); ix = fr.left + Math.random() * fr.width * 0.6; iy = Math.max(0, fr.top) + Math.random() * innerHeight * 0.6; }
        X = ix; Y = iy;
      }
      const dx = X - cx, dy = Y - cy, d = Math.max(1, Math.hypot(dx, dy)), k = Math.min(1, d / 260);
      ex += ((dx / d) * 7.5 * k - ex) * 0.14; ey += ((dy / d) * 5.5 * k - ey) * 0.14;
      lk.setAttribute("transform", `translate(${ex.toFixed(2)} ${ey.toFixed(2)})`);
      const wl = hov ? clamp((dx / r.width) * 14, -8, 8) : clamp((dx / innerWidth) * 5, -3, 3);
      lean += (wl - lean) * 0.06;
      bd.style.transform = `rotate(${lean.toFixed(2)}deg)`;
    }
    const blink = () => {
      if (vis && !gb.classList.contains("yay")) { eyes.classList.add("bk"); later(() => eyes.classList.remove("bk"), 110); }
      later(blink, 2400 + Math.random() * 3200);
    };
    readEnd();
    if (REDUCE || DBG) { gb.style.transform = `translateY(${end}%)`; f.classList.add("in"); on(window, "scroll", prog, { passive: true }); prog(); }
    else { later(blink, 2500); on(gb, "click", smile); if (totop) on(totop, "click", smile); }
    observe(new IntersectionObserver((es) => {
      const w = vis;
      vis = es[0].isIntersecting;
      if (!vis) { B.remove("inft"); return; }
      if (es[0].intersectionRatio > 0.2 || es[0].boundingClientRect.top < innerHeight * 0.75) f.classList.add("in");
      if (!w && !REDUCE && !DBG) raf(loop);
    }, { threshold: [0, 0.2, 0.4] })).observe(f);
    on(window, "resize", readEnd);
  })();

  /* eyes follow the pointer */
  const EY = { 0: ".s0 .eyes", 3: ".s4 .eyes,.mtv .eyes" };
  let px = innerWidth / 2, py = innerHeight / 2, eyeRaf = 0;
  function look() {
    eyeRaf = 0;
    if (!eyeList) eyeList = EY[cur] ? $$(EY[cur]) : [];
    eyeList.forEach((g) => {
      const r = g.ownerSVGElement.getBoundingClientRect();
      if (!r.width) return;
      const dx = clamp((px - (r.left + r.width / 2)) / (r.width * 1.6), -1, 1), dy = clamp((py - (r.top + r.height / 2)) / (r.height * 1.6), -1, 1);
      g.setAttribute("transform", `translate(${(dx * 6).toFixed(1)} ${(dy * 4.5).toFixed(1)})`);
    });
  }
  on(window, "pointermove", (e) => { px = e.clientX; py = e.clientY; if (!eyeRaf) eyeRaf = raf(look); });

  /* first paint: the picture switches on */
  if (!REDUCE && !DBG) ctx.add(() => {
    gsap.from(".s0", { scaleY: 0.004, duration: 0.7, ease: "power4.out", delay: 0.15, clearProps: "transform" });
    gsap.fromTo("#flash", { opacity: 0.9 }, { opacity: 0, duration: 0.8, delay: 0.15, ease: "power2.out" });
    gsap.from(".s0 h1 .ch", { yPercent: 118, duration: 0.9, stagger: 0.035, ease: "power3.out", delay: 0.55 });
    gsap.from(".s0 .fx", { autoAlpha: 0, y: 26, duration: 0.6, stagger: 0.1, ease: "power2.out", delay: 1.15 });
    gsap.from(".s0 .hostb", { scale: 0, rotation: -40, duration: 0.7, ease: "back.out(1.8)", delay: 1.25 });
  });
  D.fonts?.ready.then(() => alive && ScrollTrigger.refresh());

  /* after the show: the top bar follows the colour of the section under it, and each section eases in */
  (() => {
    const secs = $$(".sec"), ft = $("#ft");
    let was = false;
    const upd = () => {
      const y = 44;
      let hit = null;
      for (const s of secs) { const r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) { hit = s; break; } }
      /* the footer is drawn over the last section's rounded bottom, so once it reaches the bar it wins */
      const inF = ft && ft.getBoundingClientRect().top <= y;
      if (inF) hit = null;
      const aft = !!hit || inF;
      B.toggle("aft", aft);
      if (aft) root.style.setProperty("--barbg", getComputedStyle(hit || ft).backgroundColor);
      if (aft) {
        B.toggle("dk", !!hit && hit.hasAttribute("data-dk"));
        B.toggle("mn", !!hit && hit.hasAttribute("data-mn"));
        B.toggle("sn", !!hit && hit.hasAttribute("data-sn"));
        B.remove("tmt");
      } else if (was) {
        B.toggle("dk", cur === 6); B.toggle("mn", cur === 0 || cur === 3); B.toggle("sn", cur === 1 || cur === 4); B.toggle("tmt", cur === 2);
      }
      was = aft;
    };
    on(window, "scroll", upd, { passive: true });
    on(window, "resize", upd);
    upd();
    secs.forEach((sc) => {
      if (REDUCE || DBG) { sc.classList.add("in"); return; }
      observe(new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { sc.classList.add("in"); o.disconnect(); } }, { threshold: 0.12 })).observe(sc);
    });
    $$("[data-jump]").forEach((a) => on(a, "click", (e) => {
      const t = $(a.getAttribute("href"));
      if (!t) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(t, { duration: 1.4 });
      else t.scrollIntoView({ behavior: REDUCE ? "auto" : "smooth" });
    }));
  })();

  /* the logo follows what is behind it: inside the picture it keeps the channel's colours; over the surround, the cabinet or the backdrop it takes the version for that colour */
  (() => {
    const lk = $("#logo"), stg = $(".stage"), p = $("#tv .pic"), bz = $("#tv .bez"), cb = $("#tv .cab"), bgs = $$(".stage .bg"), ALL = ["lgo", "lgm", "lgs", "lgt", "lgg"],
      K = { "rgb(43, 217, 159)": "lgm", "rgb(255, 200, 61)": "lgs", "rgb(255, 90, 54)": "lgt", "rgb(107, 79, 245)": "lgg" };
    if (!lk) return;
    let st = "-";
    const inR = (r, x, y) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    const back = (x, y) => {
      const R = stg.getBoundingClientRect(), m = 1.5 * Math.max(innerWidth, innerHeight);
      let col = "";
      for (const b of bgs) {
        const cs = getComputedStyle(b), c = parseFloat(cs.getPropertyValue("--c")) || 0;
        if (c <= 0) continue;
        const cx = R.left + (R.width * (parseFloat(cs.getPropertyValue("--cx")) || 50)) / 100, cy = R.top + (R.height * (parseFloat(cs.getPropertyValue("--cy")) || 50)) / 100;
        if (Math.hypot(x - cx, y - cy) <= c * m) col = cs.backgroundColor;
      }
      return K[col] || "lgo";
    };
    const upd = () => {
      let s = "";
      if (!B.contains("aft")) {
        const l = lk.getBoundingClientRect(), x = l.left + l.width * 0.3, y = l.top + l.height / 2;
        s = inR(p.getBoundingClientRect(), x, y) ? "" : inR(bz.getBoundingClientRect(), x, y) ? "lgo" : inR(cb.getBoundingClientRect(), x, y) ? "lgs" : inR(stg.getBoundingClientRect(), x, y) ? back(x, y) : "lgo";
      }
      if (s !== st) { ALL.forEach((k) => B.toggle(k, k === s)); st = s; }
    };
    tick(upd);
    on(window, "scroll", upd, { passive: true });
    upd();
  })();

  /* the goodbye: as you scroll, the camera flies into the last TV until its picture fills the screen */
  (() => {
    const sec = $("#bye"), tv2 = $("#tv2"), scn = tv2.querySelector(".scan"), crw = $("#crowd"), TMAX = +(QP.get("tmax") || 1);
    let last = -1;
    const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const upd = () => {
      const r = sec.getBoundingClientRect(), W = innerWidth, H = innerHeight, pt = upright(W, H), u = pt ? Math.min(W / 90, 11) : H / 100,
        q = REDUCE ? 1 : clamp(-r.top / Math.max(1, r.height - H), 0, 1);
      let t = ease(clamp(q / 0.72, 0, 1));
      if (pt) t *= TMAX;
      B.toggle("fin", t > (pt ? TMAX * 0.6 : 0.6) && r.top < 44 && r.bottom > 44);
      if (Math.abs(t - last) < 0.0005 && last >= 0) return;
      last = t;
      if (!pt) {
        /* laptops and wider: the set keeps its size and the camera moves in on the picture until it fills the screen */
        const TW = Math.min(W, H * 1.3), s1 = Math.max(W / TW, 1.06), k0 = Math.min((0.56 * W) / (TW + 52 * u), (0.62 * H) / (124 * u)), k = k0 + (s1 - k0) * t, key = W + "x" + H;
        if (tv2.dataset.lay !== key) {
          tv2.dataset.lay = key;
          tv2.classList.remove("pt");
          tv2.style.removeProperty("--u");
          tv2.style.width = TW + "px"; tv2.style.marginLeft = -TW / 2 + "px"; tv2.style.height = H + "px"; tv2.style.marginTop = -H / 2 + "px";
          tv2.style.setProperty("--ft", "1");
          tv2.classList.add("big");
          tv2.style.setProperty("--hs", (1 / s1).toFixed(4));
          tv2.style.removeProperty("--sc");
          tv2.style.setProperty("--pr", "5");
          /* the row of chat bubbles keeps its full-screen size and sits on the screen's bottom edge at the end */
          if (crw) {
            crw.style.left = (50 - 47 * s1).toFixed(3) + "%"; crw.style.right = "auto"; crw.style.width = (94 * s1).toFixed(3) + "%";
            crw.style.transformOrigin = "50% 100%";
            crw.style.transform = `translateY(${(-H * (s1 - 1) / (2 * s1)).toFixed(1)}px) scale(${(1 / s1).toFixed(4)})`;
          }
        }
        if (scn) scn.style.opacity = (0.28 * (1 - t)).toFixed(3);
        tv2.style.transform = `translate(${(-18 * u * k0 * (1 - t)).toFixed(1)}px,0) scale(${k.toFixed(4)})`;
        tv2.style.willChange = t >= 0.999 ? "auto" : "transform";
        sec.classList.toggle("in", t > 0.92);
        return;
      }
      if (tv2.dataset.lay) {
        delete tv2.dataset.lay;
        if (scn) scn.style.removeProperty("opacity");
        tv2.style.removeProperty("will-change");
        if (crw) ["left", "right", "width", "transform-origin", "transform"].forEach((x) => crw.style.removeProperty(x));
      }
      /* upright screens: it starts as a TV and the picture grows to the whole screen */
      const h0 = Math.min(H, W * 0.74), hh = h0 + (H - h0) * t, TW = W, w = TW + (W - TW) * t,
        k0 = Math.min((0.86 * W) / (W + 16.4 * u), (0.6 * H) / (h0 + 42.4 * u)), k = k0 + (1 - k0) * t;
      tv2.classList.toggle("pt", pt);
      tv2.style.setProperty("--u", u + "px");
      tv2.style.width = w + "px"; tv2.style.marginLeft = -w / 2 + "px"; tv2.style.height = hh + "px"; tv2.style.marginTop = -hh / 2 + "px";
      tv2.style.setProperty("--ft", t.toFixed(3));
      tv2.classList.toggle("big", t > 0.7);
      tv2.style.setProperty("--hs", Math.min(1, w / W).toFixed(4));
      tv2.style.setProperty("--pr", (5 * (1 - t)).toFixed(2));
      tv2.style.setProperty("--sc", (0.28 * (1 - t)).toFixed(3));
      tv2.style.transform = `translate(${(-1.2 * u * k * (1 - t)).toFixed(1)}px,${(-21.2 * u * k * (1 - t)).toFixed(1)}px) scale(${k.toFixed(4)})`;
      sec.classList.toggle("in", t > TMAX * 0.9);
    };
    on(window, "scroll", upd, { passive: true });
    on(window, "resize", () => { last = -1; upd(); });
    tick(upd);
    upd();
  })();

  /* channel 1: the recording clock ticks */
  (() => {
    const el = $("#tc");
    let t = 42 * 60 + 17;
    if (!el) return;
    every(() => {
      t++;
      const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, x = t % 60;
      el.textContent = [h, m, x].map((n) => (n < 10 ? "0" : "") + n).join(":");
    }, 1000);
  })();

  /* good questions: point at, tap or tab to a question and its answer shows on the right */
  (() => {
    const WA = `<a href="${esc(whatsapp)}" target="_blank" rel="noopener">WhatsApp group</a>`;
    const Q = [
      ["Who teaches the workshops?", "The designers at rockpaperscissors. We teach what we’ve learned working in the industry, one topic at a time.", "mint", "cream", "ink"],
      ["Do I need to know how to code?", "No. You don’t need to write any code.", "sun", "ink", "cream"],
      ["What happens in a workshop?", "We pick one topic and teach it live on Google Meet. You watch, and ask us anything in the chat while we teach.", "lilac", "cream", "ink"],
      ["Can I watch it later?", "Yes. We record every workshop. Log in and watch it whenever you like.", "tom", "ink", "cream"],
      ["How do I hear about the next one?", `Join the ${WA}. We post every new workshop there first, about a week before it’s on the workshops page.`, "mint", "cream", "ink"],
    ];
    const l = $("#ql"), pn = $("#qpn"), a = $("#qan"), HOV = matchMedia("(hover:hover) and (pointer:fine)").matches;
    let cur = -1, h = "";
    Q.forEach((q, i) => {
      h += `<div class="qi"><button type="button" aria-controls="qa${i}"><span class="go"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span><span>${q[0]}</span><i class="pm" aria-hidden="true"></i></button><div class="qa" id="qa${i}"><div><p style="--c:var(--${q[2]})">${q[1]}</p></div></div></div>`;
    });
    l.innerHTML = h;
    const bs = $$("button", l), its = $$(".qi", l), NAR = () => innerWidth <= 860;
    const acc = (i) => its.forEach((it, j) => { const o = j === i && !it.classList.contains("op"); it.classList.toggle("op", o); bs[j].setAttribute("aria-expanded", o); });
    const set = (i) => {
      if (i === cur) return;
      cur = i;
      const q = Q[i];
      bs.forEach((b, j) => { b.classList.toggle("on", j === i); b.setAttribute("aria-pressed", j === i); });
      pn.style.setProperty("--c", `var(--${q[2]})`);
      pn.style.setProperty("--bf", `var(--${q[3]})`);
      pn.style.setProperty("--be", `var(--${q[4]})`);
      a.innerHTML = q[1];
      const qn = q[1].replace(/<[^>]+>/g, "").length;
      a.classList.toggle("qlg", qn < 70);
      a.classList.toggle("qmd", qn >= 70 && qn < 130);
      a.classList.remove("sw"); void a.offsetWidth; a.classList.add("sw");
    };
    bs.forEach((b, i) => {
      if (HOV) on(b, "mouseenter", () => { if (!NAR()) set(i); });
      on(b, "click", () => (NAR() ? acc(i) : set(i)));
      on(b, "focus", () => { if (!NAR()) set(i); });
    });
    set(0);
    if (NAR()) acc(0);
  })();

  /* what people said: the two rows drift in opposite directions, speed up with the scroll, and stop while you point at them */
  (() => {
    const R = said;
    const fig = (r, i, hide) => `<figure${r.big ? ' class="big"' : ""}${hide ? ' aria-hidden="true"' : ""} style="--c:var(--${r.color})${r.color === "grape" ? ";--t:var(--cream)" : ""};--r:${i % 2 ? 1.4 : -1.6}deg"><blockquote>“${esc(r.text)}”</blockquote><figcaption>${esc(r.name)}<span>${esc(r.who)}</span></figcaption></figure>`;
    const fill = (el, ids, n) => { let h = ""; for (let k = 0; k < n; k++) ids.forEach((i, j) => { h += fig(R[i], j, k > 0); }); el.innerHTML = h; };
    const box = $("#mqs"), a = $("#mq1"), b = $("#mq2");
    const half = Math.ceil(R.length / 2), ia = R.slice(0, half).map((_, i) => i), ib = R.slice(half).map((_, i) => i + half);
    if (REDUCE || !ib.length) { fill(a, ia, 1); fill(b, ib, 1); box.classList.add("still"); return; }
    fill(a, ia, 2);
    fill(b, ib, Math.max(2, Math.ceil(8 / ib.length)));
    let xa = 0, xb = 0, sp = 1, want = 1, ly = scrollY, boost = 0, last = 0, run = false;
    on(box, "mouseenter", () => { want = 0; }); on(box, "mouseleave", () => { want = 1; });
    on(box, "focusin", () => { want = 0; }); on(box, "focusout", () => { want = 1; });
    function loop(t) {
      if (!run || !alive) return;
      raf(loop);
      const dt = Math.min(50, t - last || 16) / 1000;
      last = t;
      const y = scrollY, d = y - ly;
      ly = y;
      boost += (Math.abs(d) * 0.9 - boost) * 0.2;
      sp += (want - sp) * 0.08;
      const v = (46 * dt + boost * 0.5) * sp, wa = a.scrollWidth / 2, wb = b.scrollWidth / 2;
      xa = (xa + v) % wa;
      xb = (xb + v * 0.85) % wb;
      a.style.transform = `translate3d(${(-xa).toFixed(1)}px,0,0)`;
      b.style.transform = `translate3d(${(xb - wb).toFixed(1)}px,0,0)`;
    }
    observe(new IntersectionObserver((es) => { const w = run; run = es[0].isIntersecting; if (run && !w) { last = 0; ly = scrollY; raf(loop); } })).observe(box);
  })();

  /* the people behind Cohorts: one giant stamp, drawn into a shadow root with its own styles */
  (() => {
    const host = $("#people");
    if (!host) return;
    const R = host.shadowRoot || host.attachShadow({ mode: "open" });
    const T = "/c/teachers/stamps/", PAL = ["#FFC83D", "#2BD99F", "#FF5A36", "#B9AAFF"], RT = [-2, 1.5, -1, 2, -1.5, 1, -2, 1.5, -1, 2, -1.5, 1, -2, 1.5, -1], N = PEOPLE.length;
    let h = `<style>${PEOPLE_CSS.replace(/^[\s\S]*?<style>|<\/style>[\s\S]*$/g, "")}</style><section class="sec" id="people-in" aria-labelledby="pp-h"><div class="giant" id="giant"><div class="teeth"></div><div class="inner"><div class="printed">` +
      `<div class="gtop"><span class="iss">Cohorts</span><span class="den">${N}<small>of us, so far</small></span></div>` +
      `<p class="toyou">To you,</p><h2 class="disp" id="pp-h">Say hi to <span class="it">all of us.</span></h2>` +
      `<p class="lede">Cohorts is run by the designers at rockpaperscissors. Some of us teach the workshops. The rest of us keep everything else going.</p><div class="cells">`;
    PEOPLE.forEach((m, i) => {
      h += `<div class="cell"><div class="st" tabindex="0" aria-label="${m.n}, ${m.role}" style="--c:${PAL[(i + Math.floor(i / 7)) % 4]};--rt:${RT[i]}deg"><div class="teeth"></div><div class="print">` +
        `<div class="por"><img class="draw" src="${T}${m.k}-pencil.webp" alt=""><img class="real" src="${T}${m.k}-wide.webp" alt=""></div>` +
        `<p class="band"><b>${m.n}</b><span${m.fit ? ' class="fit"' : ""}>${m.role}</span></p></div></div></div>`;
    });
    R.innerHTML = h + "</div></div></div></div></section>";
    const g = R.getElementById("giant");
    const fit = () => {
      const w = g.getBoundingClientRect().width;
      if (!w) return;
      const n = Math.round(w / (w < 600 ? 20 : 34)), t = w / n;
      g.style.setProperty("--t", t + "px");
      const inner = g.querySelector(".inner");
      inner.style.paddingBottom = "";
      const hgt = g.getBoundingClientRect().height;
      inner.style.paddingBottom = t * 0.9 + (Math.ceil(hgt / t) * t - hgt) + "px";
    };
    fit();
    on(window, "resize", fit);
    on(window, "load", fit);
    later(fit, 300);
    /* touch screens: no hover, so the drawing turns into the photo as each stamp scrolls through the middle of the screen */
    if (matchMedia("(hover:none)").matches && "IntersectionObserver" in window) {
      const io = observe(new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("live", e.isIntersecting)), { rootMargin: "-38% 0px -38% 0px" }));
      R.querySelectorAll(".st").forEach((st) => io.observe(st));
    }
  })();

  /* for checking layouts: ?t=<story time> holds the TV story at that moment, ?y=<section id>&o=<screens> jumps to a section */
  if (DBG) {
    const dbgGo = () => {
      if (!alive) return;
      ScrollTrigger.refresh();
      let y = 0;
      const e = QP.get("y") && $("#" + QP.get("y"));
      if (QP.has("t")) y = t2y(+QP.get("t"));
      else if (e) y = e.getBoundingClientRect().top + scrollY + (+QP.get("o") || 0) * innerHeight;
      scrollTo(0, y);
      ScrollTrigger.update();
      if (QP.has("t")) tl.time(+QP.get("t"));
      tvW = 0; tvH = 0; fitTV();
      dispatchEvent(new Event("scroll"));
    };
    $$("img[loading]").forEach((i) => { i.loading = "eager"; });
    dbgGo();
    [400, 1200, 2500, 4500].forEach((ms) => later(dbgGo, ms));
  }

  return function stop() {
    alive = false;
    offs.forEach((f) => { try { f(); } catch {} });
    ctx.revert();
    tl?.scrollTrigger?.kill();
    tl?.kill();
    lenis?.destroy();
    D.documentElement.classList.remove("still");
  };
}
