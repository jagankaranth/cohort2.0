import { NextResponse } from "next/server";
import { FIXTURES } from "@/lib/cohorts/fixtures";

/* Local development with COHORTS_FIXTURES=1 only: choose who is signed in.
   /api/dev/as?u=guest|member|google|new|admin&next=/path */
export async function GET(request) {
  if (!FIXTURES) return new NextResponse("Not found", { status: 404 });
  const url = new URL(request.url);
  const who = url.searchParams.get("u") || "member";
  const next = url.searchParams.get("next") || "/";
  const res = NextResponse.redirect(new URL(next.startsWith("/") ? next : "/", url));
  res.cookies.set("cohorts-fx-as", who, { path: "/", httpOnly: true, sameSite: "lax" });
  return res;
}
