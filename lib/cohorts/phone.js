/* The WhatsApp number field, shared by the browser and the server (from the design's assets/phone-number.js).
   clean(text): keeps a + at the start, digits and single spaces; stops at the country's length once the code is known
     (+91 takes 10 digits after the code), else at 15 digits.
   check(text): the message to show, or "" when the number is fine. The server runs it again before saving. */

/* country code: [fewest, most] digits after the code, for mobile numbers */
const LEN = {
  1: [10, 10], 7: [10, 10], 20: [10, 10], 27: [9, 9], 31: [9, 9], 33: [9, 9], 34: [9, 9], 39: [9, 10], 41: [9, 9],
  44: [10, 10], 46: [7, 9], 49: [10, 11], 60: [9, 10], 61: [9, 9], 62: [9, 12], 64: [8, 10], 65: [8, 8], 66: [9, 9],
  81: [10, 10], 82: [9, 10], 86: [11, 11], 91: [10, 10], 92: [10, 10], 94: [9, 9], 234: [10, 10], 254: [9, 9],
  353: [9, 9], 880: [10, 10], 965: [8, 8], 966: [9, 9], 968: [8, 8], 971: [9, 9], 973: [8, 8], 974: [8, 8], 977: [10, 10],
};

function code(d) {
  for (let n = 3; n > 0; n--) if (d.length >= n && Object.prototype.hasOwnProperty.call(LEN, d.slice(0, n))) return d.slice(0, n);
  return "";
}
function most(d, plus) {
  if (!plus) return 15;
  const c = code(d);
  return c ? c.length + LEN[c][1] : 15;
}

export function cleanPhone(s) {
  const t = String(s || "");
  const plus = t.replace(/^\s+/, "").charAt(0) === "+";
  let out = "", dg = "";
  t.replace(/[^\d ]/g, "").replace(/ {2,}/g, " ").replace(/^ /, "").split("").forEach((ch) => {
    if (ch === " ") { out += ch; return; }
    const next = dg + ch;
    if (next.length <= most(next, plus)) { dg = next; out += ch; }
  });
  return (plus ? "+" : "") + out;
}

export function checkPhone(s) {
  const v = String(s || "").trim(), dg = v.replace(/\D/g, "");
  if (!dg) return "Type your WhatsApp number. We send the reminder there.";
  if (v.charAt(0) !== "+") return "Add your country code at the start, like +91.";
  const c = code(dg);
  if (c && dg.length === c.length) return "Type your WhatsApp number. We send the reminder there.";
  if (c ? dg.length - c.length < LEN[c][0] : dg.length < 10) return "That number looks too short. Check it?";
  return "";
}
