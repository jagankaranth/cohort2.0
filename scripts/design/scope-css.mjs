/* Scope a design prototype's CSS to one page wrapper.

   The prototypes (Cohorts/website/*.html, Cohort-Admin/admin/assets/*.css) style
   html, body and :root directly and toggle state classes on <body>. In the React
   app each page renders inside <div class="pg-NAME">, so:

     :root, body            -> .pg-NAME
     body.foo / body:has()  -> .pg-NAME.foo / .pg-NAME:has()
     html.lenis body        -> html.lenis .pg-NAME
     html (alone)           -> html:has(.pg-NAME)
     anything else          -> .pg-NAME <selector>
     @keyframes x           -> @keyframes NAME-x (and every animation that names it)
     url(assets/...)        -> url(/c/...)

   Usage: node scripts/design/scope-css.mjs <in.css|in.html> <scope> <out.css>
*/
import fs from "node:fs";
import postcss from "postcss";

const [, , input, scope, output] = process.argv;
if (!input || !scope || !output) {
  console.error("usage: scope-css.mjs <in.css|in.html> <scope> <out.css>");
  process.exit(1);
}

let src = fs.readFileSync(input, "utf8");
if (input.endsWith(".html")) {
  src = [...src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n");
}

const S = `.pg-${scope}`;

function scopeOne(sel) {
  sel = sel.trim();
  if (!sel) return sel;
  // html alone, or html with classes, optionally followed by body / more
  let m = /^html((?:[.:\[][^\s>+~]*)?)(\s*>?\s*body((?:[.:\[][^\s>+~]*)?))?(.*)$/s.exec(sel);
  if (m) {
    const [, htmlMods, hasBody, bodyMods = "", rest] = m;
    if (hasBody) return `html${htmlMods} ${S}${bodyMods}${rest}`;
    if (!rest.trim()) return htmlMods ? `html${htmlMods}:has(${S})` : `html:has(${S})`;
    return `html${htmlMods} ${S}${rest}`;
  }
  m = /^:root((?:[.:\[][^\s>+~]*)?)(.*)$/s.exec(sel);
  if (m) return `${S}${m[1]}${m[2]}`;
  m = /^body((?:[.:\[][^\s>+~]*)?)(.*)$/s.exec(sel);
  if (m) return `${S}${m[1]}${m[2]}`;
  return `${S} ${sel}`;
}

const keyframes = new Set();
const root = postcss.parse(src);
root.walkAtRules(/keyframes$/, (at) => {
  keyframes.add(at.params.trim());
});
const kname = (n) => `${scope}-${n}`;

root.walkAtRules(/keyframes$/, (at) => {
  at.params = kname(at.params.trim());
});
root.walkRules((rule) => {
  const parent = rule.parent;
  if (parent && parent.type === "atrule" && /keyframes$/.test(parent.name)) return;
  rule.selectors = rule.selectors.map(scopeOne);
});
root.walkDecls((d) => {
  if (/^(-webkit-)?animation(-name)?$/.test(d.prop)) {
    d.value = d.value.replace(/[A-Za-z_][\w-]*/g, (w) => (keyframes.has(w) ? kname(w) : w));
  }
  if (d.value.includes("url(")) {
    d.value = d.value.replace(/url\((['"]?)(?:\.\/)?assets\//g, "url($1/c/");
  }
});

let css = root.toString();
// The sign-in prototype puts data-look on <html>; the React page puts it on the wrapper.
if (scope === "login") {
  css = css.replace(/\.pg-login \[data-look=/g, ".pg-login[data-look=").replace(/\[data-look=c\] body\[data-bg=grape\]/g, "[data-look=c][data-bg=grape]");
}

// On <body>, overflow-x:hidden is handed to the viewport. On the wrapper div it would make a
// scroll box, and position:sticky inside it (the home page's TV stage) would stop sticking.
// clip hides the overflow the same way without making a scroll box.
css = css.replace(new RegExp("(^|\\n)(" + S.replace(".", "\\.") + "\\{[^}]*?)overflow-x:hidden", "g"), "$1$2overflow-x:clip");
// The prototypes' universal reset `*{...}` has specificity 0; scoping it to `.pg-x *` made it beat
// every single-class rule (e.g. .pm-btn padding). :where() keeps it at 0, as in the design.
css = css.replace(/(^|\n)(\.pg-[a-z]+) \*\{box-sizing:border-box;margin:0;padding:0\}/g, "$1:where($2) *{box-sizing:border-box;margin:0;padding:0}");
fs.mkdirSync(output.replace(/\/[^/]+$/, ""), { recursive: true });
fs.writeFileSync(output, `/* Generated from ${input.split("/").slice(-2).join("/")} by scripts/design/scope-css.mjs. Scope: ${S} */\n` + css);
console.log(`${output}: ${keyframes.size} keyframes, ${src.length} -> ${fs.statSync(output).size} bytes`);
