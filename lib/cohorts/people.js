/* Teacher photos.

   The design ships a photo set for the team (public/c/teachers):
     clean/<key>-clean.png   cut-out on transparent, for the cover tiles (four people have one)
     stamps/<key>-real.webp  round face
     stamps/<key>-wide.webp  the stamp used in lists
   A host picks one with photo_key. An uploaded photo (photo_url) wins over the set.

   CROP: how each cut-out sits in a cover tile when several teachers share a cover,
   copied from the design (workshops.html, app-workshops.html). */

const CLEAN = new Set(["vineet", "vishal", "nikhil", "vivin"]);
const REAL = new Set(["aakarsh", "avni", "dheena", "jagan", "nikhil", "parvathy", "rajashree", "rishi", "sunayana", "vineet", "vishal", "vivin"]);
const WIDE = new Set(["aakarsh", "akhil", "ankit", "avni", "dheena", "harshitha", "jagan", "nikhil", "parvathy", "rahul", "rajashree", "rishi", "sunayana", "vineet", "vishal", "vivin"]);

export const CROP = {
  vineet: "--h:34.8cqw;--y:-7.9cqw",
  vishal: "--fx:-44.1%;--h:38.1cqw;--y:-11.2cqw;--br:1.5",
  nikhil: "--fx:-43.6%;--h:38.1cqw;--y:-11.2cqw;--br:1.42",
  vivin: "--fx:-45.6%;--h:38cqw;--y:-11.1cqw",
};

export function keyFor(h) {
  if (h.photo_key) return h.photo_key;
  const first = String(h.name || "").trim().split(/\s+/)[0].toLowerCase();
  return first.replace(/[^a-z]/g, "");
}

export function hostPhotos(h) {
  const key = keyFor(h);
  const up = h.photo_url || h.portrait_url || "";
  const wide = WIDE.has(key) ? `/c/teachers/stamps/${key}-wide.webp` : "";
  return {
    key,
    clean: up || (CLEAN.has(key) ? `/c/teachers/clean/${key}-clean.png` : wide),
    face: up || (REAL.has(key) ? `/c/teachers/stamps/${key}-real.webp` : wide),
    stamp: up || wide,
    crop: up ? "" : CROP[key] || "",
  };
}

/* A style string like "--h:34.8cqw;--y:-7.9cqw" as a React style object. */
export function cssVars(str) {
  const out = {};
  String(str || "")
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean)
    .forEach((pair) => {
      const i = pair.indexOf(":");
      if (i > 0) out[pair.slice(0, i).trim()] = pair.slice(i + 1).trim();
    });
  return out;
}
