/* The sign-in conversation (login-chat-poster.html), as a module the React page starts.

   Log in and sign up are one chat with Bubble. Left: a poster that changes with each step.
   Right: the thread and the answer box. Ported from the design's script; what changed:
     - accounts are real: /api/auth/lookup, /password, /signup, /forgot, /reset, /google, /answers
     - the account is made at the end of the sign-up questions (so the answers go with it),
       and if Supabase wants the email confirmed first, Bubble says so instead of the welcome
     - modes for the pages that come back here: questions (new Google account), reset (from the
       reset link), welcome (after confirming the email), and an expired link
     - the poster's workshop lines come from the database
   startChat(root, opts) → stop(). `root` is the .pg-login wrapper, where the design used <body>. */

const TICK_RM = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const word = (n) => WORDS[n] || String(n);
const escH = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

async function post(url, data) {
  try {
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data || {}) });
    const j = await r.json().catch(() => ({}));
    return { status: r.status, ...j };
  } catch {
    return { ok: false, error: "We couldn’t reach the server. Check your connection and try again." };
  }
}

export function startChat(R, opts) {
  const { past = [], whatsapp, mode = "start", next = "", name: knownName = "", email: knownEmail = "" } = opts;
  const D = document;
  const $ = (s) => R.querySelector(s);
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
  const offs = [];
  const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); offs.push(() => t.removeEventListener(ev, fn, o)); };
  let dead = false;

  const thread = $("#thread"), form = $("#composer"), field = $("#field"), inp = $("#inp"), note = $("#note"), below = $("#below"), showB = $("#show");
  const RM = TICK_RM();

  /* ---------- the poster: one slide per step ---------- */
  const n = past.length;
  const latest = past[0];
  const SLIDES = {
    start: { vis: "", setup: "Tutorials show you the answer.", pre: "We show the ", key: "thinking.", note: "Live design workshops with the designers at rockpaperscissors." },
    new: { vis: "ask", setup: "Every few weeks, on Google Meet.", pre: "Ask us ", key: "anything.", note: "Missed one? The recording waits for you." },
    named: { vis: "thinking", setup: n ? `${word(n)} workshop${n === 1 ? "" : "s"} so far.` : "The first one is on its way.", pre: "One more ", key: "on the way.", note: "Each one is live on Google Meet, taught by our designers." },
    back: { vis: "thinking", setup: "Welcome back. Here’s what we’ve run so far.", pre: "Every workshop, ", key: "recorded.", note: "Watch any of them from your desk." },
    made: { vis: "past", setup: n ? `Missed the first ${n === 1 ? "one" : word(n).toLowerCase()}?` : "Every workshop is recorded.", pre: "Watch them ", key: "any time.", note: "Every workshop is recorded. Start with any one." },
    place: { vis: "resume", setup: "Watch at your own pace.", pre: "Stop, then ", key: "come back.", note: "Every recording comes with its kit." },
    group: { vis: "wa", setup: "New workshops go to the group first.", pre: "Hear about them ", key: "first.", note: "About a week before they’re on the site." },
    donenew: { vis: "question", setup: "You’re all set. One tip before you go:", pre: "Come with ", key: "one question.", note: "Ask it in the chat during the workshop." },
    doneback: { vis: "resume", setup: "Good to see you again.", pre: "Pick up ", key: "where you left off.", note: "Your workshops and recordings are on your Workshops page." },
  };
  const QUESTIONS = ["How do you know when a design is done?", "What would you change first in my case study?", "How did you get your first design job?"];
  const VIS = {
    thinking:
      '<div class="vh"><div class="vc"><div class="top"><span>Our workshops</span><span>Recorded</span></div>' +
      past.slice(0, 2).map((w, i) => `<div class="vr" style="--d:${(0.45 + i * 0.4).toFixed(2)}s"><span class="v">${String(n - i).padStart(2, "0")}</span><b>${escH(w.title)}</b><small>${escH(w.date)} · ${escH(w.who)}</small></div>`).join("") +
      `<div class="vr now" style="--d:${(0.45 + Math.min(2, n) * 0.4).toFixed(2)}s"><span class="v">${String(n + 1).padStart(2, "0")}</span><b>The next one.</b><small>The WhatsApp group hears first.</small><span class="tag">Coming up</span></div></div></div>`,
    ask:
      '<div class="v2">' +
      '<div class="q" style="--d:.3s"><i>R</i><div><b>Riya</b><p>How do you decide when a screen is done?</p></div></div>' +
      '<div class="q" style="--d:1.05s"><i>A</i><div><b>Arjun</b><p>What do you cut first when the deadline moves?</p></div></div>' +
      '<div class="q" style="--d:1.8s"><i>M</i><div><b>Meera</b><p>How do you explain a choice to someone who disagrees?</p></div></div>' +
      '<div class="q host" style="--d:2.7s"><i>V</i><div><b>Vivin, teaching</b><p>Good one. Let’s do that live.</p></div></div></div>',
    question:
      '<div class="v5"><div class="tb"><small>Your first question</small><p><span class="typed"></span><i class="caret"></i></p>' +
      '<svg viewBox="0 0 44 36" aria-hidden="true"><path d="M6 0L2 34L34 0"/><path class="cover" d="M4 -4L40 -4L38 4L6 4Z"/></svg></div></div>',
    resume: latest
      ? `<div class="v6"><div class="pl"><span class="lab">Recording</span><b>${escH(latest.title.replace(/\.$/, ""))}</b><small>${escH(latest.date)} · ${escH(latest.who)}</small>` +
        '<div class="pbar"><i class="pfill"></i><i class="phead"></i></div><div class="tm"><span>41:12</span><span>' + escH(latest.len || "1:41:23") + "</span></div>" +
        '<span class="res"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>Resume</span></div></div>'
      : "",
    past: `<div class="vt"><div class="tile pw"><b>${String(Math.max(n, 1)).padStart(2, "0")}</b></div></div>`,
    wa: '<div class="vt"><div class="tile wa"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg></div></div>',
  };
  let pState = "";
  function fitVis(sl) {
    const v = sl.querySelector(".vis"), b = sl.querySelector(".vbox");
    if (!v || !b || !v.clientWidth) return;
    const k = Math.min(v.clientWidth / 560, v.clientHeight / 320, 1.3);
    b.style.transform = "translateY(-50%) scale(" + k.toFixed(3) + ")";
  }
  on(window, "resize", () => { const sl = R.querySelector(".slide:not(.out)"); if (sl) fitVis(sl); });
  function runVis(sl, kind) {
    if (kind !== "question") return;
    const out = sl.querySelector(".typed");
    let qi = 0, ci = 0, del = false;
    const tick = () => {
      if (dead || !sl.isConnected || sl.classList.contains("out")) return;
      const q = QUESTIONS[qi];
      if (!del) { ci++; out.textContent = q.slice(0, ci); if (ci >= q.length) { del = true; return later(tick, 2200); } return later(tick, 48 + Math.random() * 50); }
      ci--; out.textContent = q.slice(0, ci);
      if (ci <= 0) { del = false; qi = (qi + 1) % QUESTIONS.length; return later(tick, 400); }
      later(tick, 22);
    };
    later(tick, 900);
  }
  function desk(state) {
    const c = SLIDES[state];
    if (!c || state === pState) return;
    pState = state;
    const stage = $("#pstage");
    stage.querySelectorAll(".slide:not(.out)").forEach((o) => { o.classList.add("out"); o.setAttribute("aria-hidden", "true"); later(() => o.remove(), 480); });
    const sl = D.createElement("div");
    sl.className = "slide" + (VIS[c.vis] ? "" : " novis");
    sl.innerHTML = '<div class="vis" aria-hidden="true"><div class="vbox">' + (VIS[c.vis] || "") + '</div></div><p class="setup"></p><p class="punch"><span class="pre"></span><em></em></p><p class="pnote"></p>';
    sl.querySelector(".setup").textContent = c.setup;
    sl.querySelector(".pre").textContent = c.pre;
    sl.querySelector("em").textContent = c.key;
    sl.querySelector(".pnote").textContent = c.note;
    stage.appendChild(sl);
    fitVis(sl);
    runVis(sl, c.vis);
  }

  /* ---------- the thread ---------- */
  const wait = (ms) => new Promise((r) => later(r, RM ? 0 : ms));
  const TAIL = '<svg class="tail" viewBox="20 78 38 34" aria-hidden="true"><path d="M34.2 82L25 108L52.6 82Z"/><path class="to" d="M32.1 88.5L25 108L46.2 88.5"/></svg>';
  const SM = '<svg class="sm" viewBox="0 0 24 13"><path d="M3 11.5Q12-1.5 21 11.5"/></svg>';
  const EYES = '<span class="eyes" aria-hidden="true"><i class="e l">' + SM + '</i><i class="e r">' + SM + "</i></span>";
  const G = '<svg class="g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  const AR = '<svg class="ar" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  const STEPS = {
    email: { type: "email", ac: "email", im: "email", ph: "you@email.com", bg: "mint" },
    password: { type: "password", ac: "current-password", ph: "Your password", bg: "mint", show: true },
    name: { type: "text", ac: "name", ph: "Your name", bg: "grape" },
    newpass: { type: "password", ac: "new-password", ph: "8 or more characters", bg: "grape", show: true },
    role: { kind: "choice", bg: "grape" },
    place: { type: "text", ac: "organization", ph: "Your college", bg: "grape" },
    whatsapp: { kind: "choice", bg: "grape" },
  };
  const ROLES = ["Student", "Fresher", "Working professional"];
  const PLACE = { Student: ["Which college are you at?", "Your college"], Fresher: ["Which college did you go to?", "Your college"], "Working professional": ["Where do you work?", "Your company"] };
  let step, cur, st = {}, qn = 0, busy = false;

  const first = (s) => { const w = (s || "").trim().split(/\s+/)[0] || ""; return w.charAt(0).toUpperCase() + w.slice(1); };
  const nameFromEmail = (e) => first(String(e || "").split("@")[0].split(/[._\-+0-9]/)[0]);
  const okEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  const TYPO = { "gmial.com": "gmail.com", "gamil.com": "gmail.com", "gmai.com": "gmail.com", "gmail.co": "gmail.com", "gnail.com": "gmail.com", "gmail.con": "gmail.com", "yaho.com": "yahoo.com", "yahoo.con": "yahoo.com", "hotmial.com": "hotmail.com", "outlok.com": "outlook.com", "outlook.con": "outlook.com", "iclod.com": "icloud.com" };
  const fixTypo = (v) => { const [u, d] = v.split("@"); return d && TYPO[d] ? u + "@" + TYPO[d] : null; };

  let lcPin = true, lcUser = false;
  function lcEdges() { const t = thread.scrollTop, m = thread.scrollHeight - thread.clientHeight; thread.classList.toggle("lc-up", t > 2); thread.classList.toggle("lc-dn", m - t > 2); }
  on(thread, "touchstart", () => { lcUser = true; }, { passive: true });
  on(thread, "wheel", () => { lcUser = true; }, { passive: true });
  on(thread, "scroll", () => { if (lcUser) lcPin = thread.scrollHeight - thread.scrollTop - thread.clientHeight < 48; lcEdges(); }, { passive: true });
  let ro = null, mo = null;
  if (window.ResizeObserver) { ro = new ResizeObserver(() => { if (lcPin) thread.scrollTop = thread.scrollHeight; lcEdges(); }); ro.observe(thread); }
  mo = new MutationObserver(lcEdges);
  mo.observe(thread, { childList: true, subtree: true, characterData: true });
  const scrollEnd = () => { lcPin = true; lcUser = false; requestAnimationFrame(() => { thread.scrollTo({ top: thread.scrollHeight, behavior: RM ? "auto" : "smooth" }); lcEdges(); }); };
  const solo = () => thread.classList.toggle("solo", thread.querySelectorAll(".msg:not(.thinking)").length === 1);
  const el = (cls, html) => { const d = D.createElement("div"); d.className = cls; if (html) d.innerHTML = html; return d; };

  function demote() { thread.querySelectorAll(".msg.bot.current").forEach((m) => m.classList.remove("current", "shut", "peek", "blink", "worried")); }
  async function think(ms) { const t = el("msg bot thinking", '<div class="b">' + EYES + TAIL + "</div>"); t.setAttribute("aria-hidden", "true"); thread.appendChild(t); scrollEnd(); await wait(ms); t.remove(); }
  async function say(text, o = {}) {
    await think(o.think || 400);
    if (dead) return null;
    demote();
    const m = el("msg bot current enter" + (o.smile ? " smile" : "") + (text.length > 64 ? " long" : ""), '<div class="b">' + EYES + '<p class="t" id="q' + ++qn + '"></p>' + TAIL + "</div>");
    const t = m.querySelector(".t");
    t.setAttribute("aria-label", text);
    const ws = text.split(" ");
    ws.forEach((w, i) => { const s = D.createElement("span"); s.className = "w"; s.style.setProperty("--i", i); s.textContent = w; s.setAttribute("aria-hidden", "true"); t.append(s, i < ws.length - 1 ? " " : ""); });
    if (o.sub) { const p = D.createElement("p"); p.className = "sub"; p.textContent = o.sub; m.querySelector(".b").insertBefore(p, m.querySelector(".tail")); }
    if (o.bar) { const b = el("bar", "<i></i>"); m.querySelector(".b").insertBefore(b, m.querySelector(".tail")); }
    thread.appendChild(m); cur = m; solo(); scrollEnd();
    return m;
  }
  async function ask(s, text, sub) { const m = await say(text, { sub }); if (!m) return; m.dataset.step = s; setStep(s); return m; }

  function reply(text, q, val, canChange, fly) {
    const m = el("msg you", '<div class="b"><span class="rt"></span>' + TAIL + "</div>");
    const rt = m.querySelector(".rt");
    if (text.includes("@") && !/\s/.test(text)) text.split(/([@.])/).forEach((x) => { if (x === ".") rt.append(D.createElement("wbr")); rt.append(x); if (x === "@") rt.append(D.createElement("wbr")); });
    else rt.textContent = text;
    if (canChange) { const b = D.createElement("button"); b.type = "button"; b.className = "chg"; b.textContent = "Change"; b.setAttribute("aria-label", "Change " + text); b.onclick = () => rewind(q, val); m.appendChild(b); }
    thread.appendChild(m); solo();
    if (!fly || RM || form.hidden || !m.animate) { scrollEnd(); return Promise.resolve(); }
    inp.readOnly = true; inp.placeholder = ""; scrollEnd();
    return wait(260);
  }

  const PAINT = { mint: "#2BD99F", grape: "#6B4FF5", sun: "#FFC83D" };
  let org = null;
  on(window, "click", (e) => { if (e.clientX || e.clientY) org = [e.clientX, e.clientY]; }, true);
  function paint(name, instant) {
    const prev = R.dataset.bg;
    if (prev === name && !instant) return;
    R.querySelectorAll(".wipe").forEach((w) => w.remove());
    R.dataset.bg = name;
    if (instant || RM || prev === name || !R.animate) { R.style.setProperty("--paint", PAINT[name]); return; }
    R.style.setProperty("--paint", PAINT[prev] || PAINT.mint);
    const [x, y] = org || [innerWidth / 2, innerHeight];
    const w = D.createElement("div"); w.className = "wipe"; w.style.background = PAINT[name]; R.insertBefore(w, R.firstChild);
    const a = w.animate([{ clipPath: "circle(0px at " + x + "px " + y + "px)" }, { clipPath: "circle(150vmax at " + x + "px " + y + "px)" }], { duration: 750, easing: "cubic-bezier(.4,0,.2,1)" });
    a.finished.then(() => { R.style.setProperty("--paint", PAINT[name]); w.remove(); }, () => {});
  }
  const capsEl = $("#caps");
  function caps(e) { const pw = step === "password" || step === "newpass"; capsEl.hidden = !(pw && e.getModifierState && e.getModifierState("CapsLock")); }
  on(inp, "keydown", caps); on(inp, "keyup", caps);

  if (window.visualViewport && matchMedia("(hover:none) and (pointer:coarse)").matches) {
    const vv = visualViewport, root = D.documentElement, full = () => Math.max(innerHeight, root.clientHeight);
    let ft = 0;
    const fit = () => {
      if (vv.scale > 1.01) return;
      const h = Math.round(vv.height);
      root.style.setProperty("--lc-vh", h + "px");
      R.classList.toggle("lc-kb", h < full() - 120 || (h < screen.height * 0.62 && D.activeElement === inp));
      scrollTo(0, 0); scrollEnd();
      clearTimeout(ft); ft = later(() => { if (lcPin) { thread.scrollTop = thread.scrollHeight; lcEdges(); } }, 420);
    };
    on(vv, "resize", fit);
    on(vv, "scroll", () => { if (vv.offsetTop > 0 && vv.scale <= 1.01) scrollTo(0, 0); });
  }
  function rewind(q, val) {
    if (busy) return;
    while (q.nextSibling) q.nextSibling.remove();
    solo(); demote(); q.classList.add("current"); cur = q; setStep(q.dataset.step);
    inp.value = val || ""; sync(); inp.focus(); inp.select();
    const s = q.dataset.step;
    if (s === "email") { delete st.name; desk("start"); }
    if (s === "name") desk("new");
    if (s === "password") desk("back");
    if (s === "role") desk("made");
    if (s === "place") desk("place");
    if (s === "whatsapp") desk("group");
  }

  function setStep(s) {
    step = s;
    const d = STEPS[s];
    paint(d.bg); capsEl.hidden = true; inp.name = s === "newpass" ? "new-password" : s;
    form.hidden = false; field.hidden = !!d.kind; clearNote();
    if (d.kind) return choices(s);
    inp.readOnly = false; inp.type = d.type; inp.autocomplete = d.ac; inp.inputMode = d.im || "text"; inp.placeholder = d.ph; inp.value = "";
    inp.autocapitalize = s === "name" ? "words" : "off";
    inp.setAttribute("aria-labelledby", cur.querySelector(".t").id);
    showB.hidden = !d.show; showB.textContent = "Show"; showB.setAttribute("aria-pressed", "false");
    below.innerHTML = "";
    if (s === "email") {
      const g = D.createElement("button"); g.type = "button"; g.className = "pill"; g.innerHTML = G + "Continue with Google"; g.onclick = google; below.append(g);
      const c = D.createElement("p"); c.className = "consent";
      c.innerHTML = 'By continuing with Google, you agree to the <a href="/terms" target="_blank" rel="noopener">Terms</a> and <a href="/privacy" target="_blank" rel="noopener">Privacy policy</a>.';
      below.append(c);
    }
    if (s === "password") { const f = D.createElement("button"); f.type = "button"; f.className = "lnk"; f.textContent = "I forgot my password"; f.onclick = forgot; below.append(f); }
    if (s === "newpass") {
      below.innerHTML = '<div class="rules" aria-live="polite"><span data-r="len">8 or more characters</span><span data-r="let">A letter</span><span data-r="num">A number</span></div>' +
        (st.reset ? "" : '<p class="consent">By creating an account, you agree to the <a href="/terms" target="_blank" rel="noopener">Terms</a> and <a href="/privacy" target="_blank" rel="noopener">Privacy policy</a>.</p>');
    }
    scrollEnd();
    if (s === "place") { const p = PLACE[st.role]; inp.placeholder = p ? p[1] : "College or company"; inp.autocapitalize = "words"; below.append(skipBtn(s)); }
    sync();
    if (!matchMedia("(hover:none)").matches || thread.children.length > 1) inp.focus({ preventScroll: true });
  }
  function skipBtn(s) { const b = D.createElement("button"); b.type = "button"; b.className = "lnk"; b.textContent = "Skip this one"; b.onclick = () => pick(s, "Skip"); return b; }
  function choices(s) {
    below.innerHTML = "";
    const g = D.createElement("div"); g.className = "opts"; g.setAttribute("role", "group"); g.setAttribute("aria-labelledby", cur.querySelector(".t").id);
    const add = (label, ink, href) => {
      const b = D.createElement(href ? "a" : "button");
      b.className = "pill" + (ink ? " ink" : "");
      if (href) { b.href = href; b.target = "_blank"; b.rel = "noopener"; b.innerHTML = escH(label) + AR; } else { b.type = "button"; b.textContent = label; }
      b.addEventListener("click", () => pick(s, label));
      g.append(b);
      return b;
    };
    if (s === "role") ROLES.forEach((r) => add(r));
    if (s === "whatsapp") { add("Join the community", true, whatsapp); add("No thanks"); }
    below.append(g);
    if (s === "role") below.append(skipBtn(s));
    if (!matchMedia("(hover:none)").matches) { const f = g.querySelector(".pill"); f && f.focus({ preventScroll: true }); }
    scrollEnd();
  }
  async function pick(s, val) {
    if (busy) return;
    busy = true; const q = cur; below.innerHTML = ""; clearNote(); form.hidden = true;
    await reply(val, q, val === "Skip" ? "" : val, s !== "whatsapp", false);
    await nextStep(s, val === "Skip" ? null : val);
    busy = false;
  }
  async function nextStep(s, val) {
    if (s === "role") { st.role = val; st.place = null; desk("place"); const p = PLACE[val]; await ask("place", p ? p[0] : "Where do you study or work?"); }
    else if (s === "place") { st.place = val; desk("group"); await ask("whatsapp", "Last one. Want to hear about new workshops first?", "We post them in our WhatsApp group before anywhere else."); }
    else if (s === "whatsapp") { st.wa = val !== "No thanks"; await finishSignup(); }
  }
  function err(msg, action) {
    note.hidden = false; note.textContent = msg;
    if (action) { const b = D.createElement("button"); b.type = "button"; b.textContent = action[0]; b.onclick = action[1]; note.append(b); }
    field.classList.remove("shake"); void field.offsetWidth; field.classList.add("shake");
    if (cur) { cur.classList.add("worried"); later(() => cur && cur.classList.remove("worried"), 900); }
    scrollEnd();
  }
  function clearNote() { note.hidden = true; note.textContent = ""; }

  function sync() {
    field.classList.toggle("empty", !inp.value);
    if (!cur) return;
    const pw = step === "password" || step === "newpass", shown = inp.type === "text" && pw;
    cur.classList.toggle("shut", pw && !!inp.value && !shown);
    cur.classList.toggle("peek", pw && shown);
    const r = Math.min(1, (inp.selectionStart ?? inp.value.length) / 26);
    const eyes = cur.querySelector(".eyes");
    if (eyes && D.activeElement === inp) { eyes.style.setProperty("--lx", (-3 + r * 9).toFixed(1) + "px"); eyes.style.setProperty("--ly", "4px"); }
    if (step === "newpass") {
      const v = inp.value, set = (k, ok) => { const e = below.querySelector("[data-r=" + k + "]"); e && e.classList.toggle("ok", ok); };
      set("len", v.length >= 8); set("let", /[a-z]/i.test(v)); set("num", /\d/.test(v));
    }
  }
  on(inp, "input", () => { sync(); if (!note.hidden && step !== "email") clearNote(); });
  on(inp, "keyup", sync); on(inp, "click", sync); on(inp, "focus", sync);
  on(inp, "blur", () => { const e = cur && cur.querySelector(".eyes"); if (e) e.style.setProperty("--ly", "0px"); });
  on(window, "pointermove", (e) => {
    if (!cur || D.activeElement === inp) return;
    const eyes = cur.querySelector(".eyes"); if (!eyes) return;
    const r = eyes.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1;
    eyes.style.setProperty("--lx", ((dx / d) * 5).toFixed(1) + "px"); eyes.style.setProperty("--ly", ((dy / d) * 4).toFixed(1) + "px");
  });
  (function blink() {
    later(() => {
      if (cur && !cur.classList.contains("shut") && !cur.classList.contains("smile")) { cur.classList.add("blink"); later(() => cur && cur.classList.remove("blink"), 140); }
      blink();
    }, 2600 + Math.random() * 2600);
  })();
  on(showB, "pointerdown", (e) => { if (D.activeElement === inp) e.preventDefault(); });
  showB.onclick = () => {
    const onn = inp.type === "password", l = inp.value.length;
    inp.type = onn ? "text" : "password"; showB.textContent = onn ? "Hide" : "Show"; showB.setAttribute("aria-pressed", String(onn)); sync();
    if (D.activeElement !== inp) inp.focus({ preventScroll: true });
    try { inp.setSelectionRange(l, l); } catch {}
  };

  /* ---------- the conversation ---------- */
  const goNext = () => next || "/me/workshops";

  on(form, "submit", async (e) => {
    e.preventDefault();
    if (busy) return;
    { const r = $("#send").getBoundingClientRect(); org = [r.left + r.width / 2, r.top + r.height / 2]; }
    const raw = inp.value.trim();
    const q = cur;
    if (step === "email") {
      const v = raw.toLowerCase();
      if (!v) return err("Type your email first.");
      if (!okEmail(v)) return err("That doesn’t look like an email. Check for a typo?");
      const fx = fixTypo(v);
      if (fx && st.typoSeen !== v) { st.typoSeen = v; return err("Did you mean " + fx + "?", ["Use that", () => { inp.value = fx; sync(); clearNote(); form.requestSubmit(); }]); }
      busy = true;
      const look = await post("/api/auth/lookup", { email: v });
      if (!look.ok) { busy = false; return err(look.error || "Something went wrong. Try again?"); }
      st.email = v; $("#user").value = v;
      const f = reply(v, q, v, true, true); inp.value = ""; sync(); await f;
      if (look.kind === "google") {
        desk("back");
        await say("Welcome back, " + nameFromEmail(v) + ". You signed up with Google.", { sub: "Continue with Google to log in. There’s no password to type." });
        form.hidden = false; field.hidden = true; below.innerHTML = "";
        const g = D.createElement("button"); g.type = "button"; g.className = "pill ink"; g.innerHTML = G + "Continue with Google"; g.onclick = google; below.append(g);
      } else if (look.kind === "email") {
        desk("back");
        await ask("password", "Welcome back, " + nameFromEmail(v) + ". What’s your password?", "We won’t look.");
      } else {
        desk("new");
        await ask("name", "You’re new here. What should we call you?");
      }
      busy = false;
      return;
    }
    if (step === "password") {
      if (!raw) return err("Type your password first.");
      busy = true;
      const r = await post("/api/auth/password", { email: st.email, password: raw });
      if (!r.ok) {
        busy = false;
        inp.select();
        if (r.status === 429) return err(r.error);
        if (r.unconfirmed) return err("Confirm your email first. Open the link we sent when you signed up.");
        st.bad = (st.bad || 0) + 1;
        return st.bad > 1 ? err("Still not it. Want a reset link?", ["Send me one", forgot]) : err("That’s not the one. Try again.");
      }
      const f = reply("••••••••", q, "", false, true); inp.value = ""; sync(); await f;
      await done(first(r.name) || nameFromEmail(st.email));
      busy = false;
      return;
    }
    if (step === "name") {
      if (!raw) return err("Type the name you’d like us to use.");
      busy = true; st.name = raw; desk("named");
      const f = reply(raw, q, raw, true, true); inp.value = ""; sync(); await f;
      await ask("newpass", "Nice to meet you, " + first(raw) + ". Pick a password.", "We won’t look.");
      busy = false;
      return;
    }
    if (step === "newpass") {
      if (raw.length < 8 || !/[a-z]/i.test(raw) || !/\d/.test(raw)) return err("Use 8 or more characters, with a letter and a number.");
      busy = true;
      if (st.reset) {
        const r = await post("/api/auth/reset", { password: raw });
        if (!r.ok) { busy = false; return err(r.error || "Something went wrong. Try again?"); }
        const f = reply("••••••••", q, "", false, true); inp.value = ""; sync(); await f;
        await done(first(knownName) || "", false, "Your password is changed.");
        busy = false;
        return;
      }
      st.pass = raw;
      const f = reply("••••••••", q, "", false, true); inp.value = ""; sync(); await f;
      thread.querySelectorAll(".chg").forEach((b) => b.remove());
      form.hidden = true; desk("made");
      await ask("role", "What do you do right now?", "Three quick ones, then you’re done.");
      busy = false;
      return;
    }
    if (step === "place") {
      if (!raw) return err("Type a name, or skip this one.");
      busy = true;
      const f = reply(raw, q, raw, true, true); inp.value = ""; sync(); await f;
      await nextStep("place", raw);
      busy = false;
    }
  });

  /* the end of the sign-up questions: make the account (email), or save the answers (Google) */
  async function finishSignup() {
    form.hidden = true;
    thread.querySelectorAll(".chg").forEach((b) => b.remove());
    if (st.google) {
      await post("/api/auth/answers", { occupation: st.role || "", organisation: st.place || "" });
      return done(first(st.name), true);
    }
    await think(500);
    const r = await post("/api/auth/signup", { email: st.email, password: st.pass, name: st.name, occupation: st.role || "", organisation: st.place || "", next: goNext() });
    st.pass = "";
    if (!r.ok) {
      if (r.exists) {
        desk("back");
        return ask("password", "There’s already an account with this email. What’s its password?", "We won’t look.");
      }
      await say(r.error || "We couldn’t make your account just now.", { sub: "Nothing was saved. Refresh the page to try again." });
      return;
    }
    if (r.confirm) {
      paint("sun"); desk("donenew");
      await say("One last thing, " + first(st.name) + ". Check your email.", { smile: true, think: 600, sub: "We’ve sent a link to " + st.email + ". Open it to confirm it’s you, and you’re in." });
      return;
    }
    return done(first(st.name), true);
  }

  function google() {
    if (busy) return;
    busy = true;
    reply("Continue with Google", cur, "", false);
    form.hidden = true;
    later(() => { location.href = "/api/auth/google?next=" + encodeURIComponent(goNext()); }, RM ? 0 : 350);
  }

  async function forgot() {
    if (busy) return;
    busy = true; clearNote(); reply("I forgot my password", cur, "", false); form.hidden = true;
    const r = await post("/api/auth/forgot", { email: st.email });
    if (!r.ok && r.status === 429) { await say(r.error); busy = false; return; }
    await say("It happens to all of us. Check your email.", { sub: "We’ve sent a reset link to " + st.email + ". It can take a minute to arrive." });
    form.hidden = false; field.hidden = true; below.innerHTML = "";
    if (/@(gmail|googlemail)\.com$/.test(st.email)) { const a = D.createElement("a"); a.className = "pill ink"; a.href = "https://mail.google.com"; a.target = "_blank"; a.rel = "noopener"; a.innerHTML = "Open Gmail" + AR; below.append(a); }
    const again = D.createElement("button"); again.type = "button"; again.className = "pill"; below.append(again);
    let left = 30;
    const tick = () => { if (left > 0) { again.textContent = "Send it again in " + left + "s"; again.setAttribute("aria-disabled", "true"); left--; st.timer = later(tick, 1000); } else { again.textContent = "Send it again"; again.removeAttribute("aria-disabled"); } };
    tick();
    again.onclick = async () => { if (again.getAttribute("aria-disabled")) return; left = 30; tick(); await post("/api/auth/forgot", { email: st.email }); await say("Sent again. Check your spam folder too.", { think: 400 }); };
    const back = D.createElement("button"); back.type = "button"; back.className = "lnk"; back.textContent = "I remember it now";
    back.onclick = async () => { clearTimeout(st.timer); if (busy) return; busy = true; reply("I remember it now", cur, "", false); form.hidden = true; await ask("password", "Good. What’s your password?", "We still won’t look."); busy = false; };
    below.append(back);
    busy = false;
  }

  /* ---------- the welcome: you join the crowd ---------- */
  const WCOL = { ink: "#1E1A2E", cream: "#FFF7EC", mint: "#2BD99F", tom: "#FF5A36", grape: "#6B4FF5" };
  function wbub(k) {
    const f = WCOL[k], e = k === "grape" || k === "tom" || k === "ink" ? WCOL.cream : WCOL.ink;
    return '<svg viewBox="6 8 110 106" aria-hidden="true"><g transform="rotate(-4 60 88)"><path d="M34.2 82L25 108L52.6 82Z" fill="' + f + '" stroke="' + f + '" stroke-width="7" stroke-linejoin="round"/><rect x="14" y="18" width="92" height="70" rx="30.8" fill="' + f + '"/>' +
      '<g class="wey" fill="' + e + '"><ellipse cx="46.2" cy="47.4" rx="4.2" ry="5.2"/><ellipse cx="73.8" cy="47.4" rx="4.2" ry="5.2"/></g>' +
      '<g class="wsm" fill="none" stroke="' + e + '" stroke-width="4.2" stroke-linecap="round"><path d="M40.4 50.5Q46.2 42.5 52 50.5"/><path d="M68 50.5Q73.8 42.5 79.6 50.5"/></g></g></svg>';
  }
  const CROWD = [[5, 11, "tom", 3, 1], [14, 9, "cream", 6, 1], [23, 12, "grape", 2, 0], [32, 9, "mint", 5, 0], [41, 11, "cream", 2.5, 0], [59, 11, "tom", 2.5, 0], [68, 12, "mint", 4.5, 0], [77, 9, "grape", 2, 0], [86, 11, "cream", 5.5, 1], [95, 9, "tom", 3, 1]];
  /* the one button: their Workshops page; or the workshop they came from, if it was a past one (it opens with the recording) */
  function wone() {
    const nx = goNext();
    const m = /^\/me\/workshops\/[a-z0-9-]+/.exec(nx);
    return '<div class="wgo"><a class="pill ink" href="' + escH(m ? nx : "/me/workshops") + '">' + (m ? "Open the workshop" : "See the workshops") + AR + "</a></div>";
  }
  function welcome(name) {
    const [ox, oy] = org || [innerWidth / 2, innerHeight];
    const w = D.createElement("div");
    w.className = "wc"; w.id = "wc"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-labelledby", "wcH");
    w.style.setProperty("--ox", ox + "px"); w.style.setProperty("--oy", oy + "px");
    const words = ["You’re", "a"].map((t, i) => '<span style="--i:' + i + '">' + t + "</span>").join(" ") + ' <span style="--i:2"><em>Cohortian</em></span> <span style="--i:3">now.</span>';
    w.innerHTML = '<h2 id="wcH"><span class="hi"></span><span class="big">' + words + "</span></h2>" + wone() + '<div class="wcrowd" aria-hidden="true"></div>';
    w.querySelector(".hi").textContent = name ? "Welcome in, " + name + "." : "Welcome in.";
    const crowd = w.querySelector(".wcrowd");
    const mk = (x, k, col, b, edge, cls, dl, hd) => {
      const d = D.createElement("span");
      d.className = "wb" + (edge ? " edge" : "") + (cls ? " " + cls : "");
      d.style.cssText = "--x:" + x + "%;--k:" + k + ";--b:" + b + "svh;--dl:" + dl + "s;--hd:" + hd + "s";
      d.innerHTML = '<span class="h">' + wbub(col) + "</span>";
      crowd.appendChild(d);
      return d;
    };
    const PH = { 2: 12, 4: 31, 5: 69, 6: 88 };
    CROWD.forEach((c, i) => { const d = mk(c[0], c[1], c[2], c[3], c[4], i in PH ? "ph" : "", (0.05 + i * 0.07).toFixed(2), ((Math.abs(c[0] - 50) / 9) * 0.07 + 0.15).toFixed(2)); if (i in PH) d.style.setProperty("--xp", PH[i] + "%"); });
    const you = mk(50, 13, "ink", 1.5, 0, "you", 0, 0);
    const tag = D.createElement("span"); tag.className = "tag"; tag.textContent = name || "You"; you.appendChild(tag);
    R.appendChild(w);
    const all = [...w.querySelectorAll(".wb")];
    const look = (x, y) => all.forEach((b) => {
      const r = b.getBoundingClientRect(), dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height * 0.4), d = Math.hypot(dx, dy) || 1;
      b.querySelector(".wey").style.transform = "translate(" + ((dx / d) * 5).toFixed(1) + "px," + ((dy / d) * 4).toFixed(1) + "px)";
    });
    const firstA = w.querySelector(".wgo a");
    let landed = false;
    w.querySelectorAll(".wgo a").forEach((a) => { const f = () => { if (landed) { const r = a.getBoundingClientRect(); look(r.left + r.width / 2, r.top + r.height / 2); } }; a.addEventListener("focus", f); a.addEventListener("pointerenter", f); });
    const T = RM ? [0, 0, 0] : [1000, 1950, 2700];
    later(() => w.classList.add("up"), T[0]);
    later(() => { look(innerWidth / 2, 0); w.classList.add("drop"); }, T[1]);
    later(() => { w.classList.add("landed"); landed = true; firstA.focus({ preventScroll: true }); }, T[2]);
    w.addEventListener("pointermove", (e) => { if (landed) look(e.clientX, e.clientY); });
  }

  async function done(name, isNew, line) {
    paint("sun"); form.hidden = true; desk(isNew ? "donenew" : "doneback");
    thread.querySelectorAll(".chg").forEach((b) => b.remove());
    if (isNew) {
      await say("That’s everything" + (name ? ", " + name : "") + ".", { smile: true, think: 600 });
      await wait(1100);
      if (cur) { const e = cur.querySelector(".eyes").getBoundingClientRect(); org = [e.left + e.width / 2, e.top + e.height / 2]; }
      welcome(name);
      return;
    }
    await say(line || "You’re in" + (name ? ", " + name : "") + ".", { smile: true, sub: "Taking you back to where you were.", bar: true, think: 520 });
    form.hidden = false; field.hidden = true; clearNote();
    below.innerHTML = '<a class="pill ink" href="' + escH(goNext()) + '">Go now' + AR + "</a>";
    let gone = false;
    const go = () => { if (!gone) { gone = true; location.replace(goNext()); } };
    below.querySelector("a").addEventListener("click", (e) => { e.preventDefault(); go(); });
    later(go, RM ? 600 : 1700);
  }

  /* ---------- start ---------- */
  async function start() {
    thread.innerHTML = ""; st = {}; cur = null; busy = true; form.hidden = true; paint("mint", true); desk("start");
    if (mode === "expired") await say("That link has expired, or it was already used.", { sub: "Let’s start again." });
    if (mode === "google-error") await say("Google didn’t let us in that time.", { sub: "Try again, or use your email." });
    await ask("email", "Hi. What’s your email?", "Have an account? We’ll log you in. New here? We’ll create one.");
    busy = false;
  }
  async function questions() {
    thread.innerHTML = ""; st = { google: true, name: knownName, email: knownEmail }; cur = null; busy = true; form.hidden = true;
    paint("grape", true); desk("made");
    await say("Your account is made" + (first(knownName) ? ", " + first(knownName) : "") + ".", { smile: true, think: 500, sub: "You signed up with Google, so there’s no password to remember." });
    await ask("role", "What do you do right now?", "Three quick ones, then you’re done.");
    busy = false;
  }
  async function reset() {
    thread.innerHTML = ""; st = { reset: true }; cur = null; busy = true; form.hidden = true; paint("grape", true); desk("back");
    await ask("newpass", "Let’s pick a new password" + (first(knownName) ? ", " + first(knownName) : "") + ".", "8 or more characters, with a letter and a number.");
    busy = false;
  }

  if (mode === "welcome") { paint("sun", true); desk("donenew"); welcome(first(knownName)); }
  else if (mode === "questions") questions();
  else if (mode === "reset") reset();
  else start();

  return () => {
    dead = true;
    offs.forEach((f) => f());
    timers.forEach(clearTimeout);
    ro?.disconnect();
    mo?.disconnect();
  };
}
