/* Formatting shared by the server and the browser. Every date on the site is India time. */

const TZ = "Asia/Kolkata";

export function fmt(iso, opts) {
  if (!iso) return "";
  const d = typeof iso === "string" && iso.length === 10 ? new Date(iso + "T12:00:00+05:30") : new Date(iso);
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, ...opts }).format(d).replace(/\bSept\b/, "Sep");
}

export const shortDate = (iso) => fmt(iso, { day: "numeric", month: "short", year: "numeric" });
export const longDate = (iso) => fmt(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const dayMonth = (iso) => fmt(iso, { weekday: "long", day: "numeric", month: "long" });

export function clock(iso) {
  return fmt(iso, { hour: "numeric", minute: "2-digit", hour12: true }).replace(/\s?([ap])\.?m\.?/i, (m, p) => " " + p.toLowerCase() + "m");
}

/* "2 h 26 min", "1 h", "45 min" */
export function runtime(mins) {
  const n = Number(mins) || 0;
  if (!n) return "";
  const h = Math.floor(n / 60);
  const m = n % 60;
  return [h ? `${h} h` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
}

/* "Vineet, Vishal and Nikhil" */
export function joinNames(list) {
  const a = list.filter(Boolean);
  return a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a[0] || "";
}

export function firstName(name) {
  return String(name || "").trim().split(/\s+/)[0] || "";
}

export function initial(name) {
  return (String(name || "?").trim()[0] || "?").toUpperCase();
}

export function fileSize(bytes) {
  const b = Number(bytes) || 0;
  if (!b) return "";
  return b >= 1e6 ? (b / 1e6).toFixed(1).replace(/\.0$/, "") + " MB" : Math.max(1, Math.round(b / 1e3)) + " KB";
}

/* YouTube id from an id, a watch link, youtu.be, embed, shorts or live link. */
export function youtubeId(value) {
  const s = String(value || "").trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = /(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/.exec(s);
  return m ? m[1] : "";
}

/* Split a title into its plain start and its italic end ("shortlisted."). */
export function titleParts(title, italic) {
  const t = String(title || "").trim();
  let it = String(italic || "").trim();
  if (!it) {
    const words = t.split(/\s+/);
    it = words.length > 1 ? words[words.length - 1] : "";
  }
  const base = it.replace(/\.$/, "");
  const idx = base ? t.toLowerCase().lastIndexOf(base.toLowerCase()) : -1;
  if (idx < 0) return { head: t, italic: "" };
  const end = t.slice(idx).trim();
  return { head: t.slice(0, idx).trim(), italic: /\.$/.test(end) ? end : end + "." };
}

export const COLORS = { sun: "#FFC83D", tom: "#FF5A36", mint: "#2BD99F", lilac: "#B9AAFF", grape: "#6B4FF5", cream: "#FFF7EC", ink: "#1E1A2E" };
export const COLOR_CYCLE = ["sun", "tom", "mint", "lilac"];
