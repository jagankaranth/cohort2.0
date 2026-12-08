import "server-only";
import { NextResponse } from "next/server";
import { siteOrigin, requestOrigin } from "@/lib/site-url";
import { safeNext } from "@/lib/safe-next";

/* Shared bits for /api/auth/*. */

const hits = new Map();
/* A small in-memory limit per IP and bucket: `max` requests per `windowMs`.
   Per server process; enough to stop a script hammering one instance. */
export function limited(request, bucket, max = 20, windowMs = 60_000) {
  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || request.headers.get("x-real-ip") || "local";
  const key = bucket + ":" + ip;
  const now = Date.now();
  const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > windowMs) hits.delete(k);
  return list.length > max;
}

export const json = (body, status = 200) => NextResponse.json(body, { status });
export const tooMany = () => json({ ok: false, error: "Too many tries. Wait a minute, then try again." }, 429);

export async function body(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

export function cleanEmail(v) {
  const e = String(v || "").trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 254 ? e : "";
}

/* Same-site path only, or "". */
export function safePath(v) {
  return safeNext(v, "");
}

export function origin(request) {
  return siteOrigin(requestOrigin(request));
}

export function passwordOk(p) {
  const s = String(p || "");
  return s.length >= 8 && s.length <= 72 && /[a-z]/i.test(s) && /\d/.test(s);
}

export const OCCUPATIONS = ["Student", "Fresher", "Working professional"];
