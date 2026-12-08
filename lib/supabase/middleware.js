import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

/* Runs on every page request.

   1. Refreshes the Supabase session cookie (must come first).
   2. Signed out and asking for a member page (/me) or admin: go to /login,
      with ?next= so logging in comes straight back.
   3. Signed in and opening /login: there is nothing to log in to, so go on to
      ?next= (same site only) or the member's Workshops page.

   Whether someone is an admin is checked by the admin pages themselves
   (lib/cohorts/viewer.js); here a signed-in session is enough to pass. */

const PROTECTED = ["/me", "/admin"];
const matches = (path, base) => path === base || path.startsWith(base + "/");

function safeNext(raw) {
  const v = String(raw || "");
  return v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v : "";
}

export async function updateSession(request) {
  let response = NextResponse.next({ request });

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return response;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    }
  );

  // IMPORTANT: refreshes the auth token; nothing may run between createServerClient and getUser.
  let {
    data: { user },
  } = await supabase.auth.getUser();
  // Local test data (COHORTS_FIXTURES=1): the cohorts-fx-as cookie stands in for a session.
  if (process.env.COHORTS_FIXTURES === "1" && process.env.NODE_ENV !== "production") {
    const who = request.cookies.get("cohorts-fx-as")?.value || "guest";
    user = who === "guest" ? null : { id: who };
  }

  const { pathname, search } = request.nextUrl;

  const redirect = (path) => {
    const url = request.nextUrl.clone();
    const [p, q = ""] = path.split("?");
    url.pathname = p;
    url.search = q ? "?" + q : "";
    const res = NextResponse.redirect(url);
    // keep any refreshed session cookie on the redirect
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  };

  if (!user && PROTECTED.some((p) => matches(pathname, p))) {
    return redirect("/login?next=" + encodeURIComponent(pathname + (search || "")));
  }

  // /login?welcome is the screen right after signing up, and ?step= finishes a
  // Google sign-up: both are for someone who is signed in.
  if (user && pathname === "/login" && !request.nextUrl.searchParams.has("welcome") && !request.nextUrl.searchParams.has("step")) {
    return redirect(safeNext(request.nextUrl.searchParams.get("next")) || "/me/workshops");
  }

  return response;
}
