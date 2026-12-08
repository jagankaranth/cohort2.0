import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { readUpload } from "@/lib/uploads";
import { getViewer } from "@/lib/cohorts/viewer";
import { FIXTURES, workshops as fxWorkshops } from "@/lib/cohorts/fixtures";

/* One kit file, for someone signed in. The kit is part of what an account gets,
   so the file is read on the server and sent here; its stored path is never
   handed to the browser. A file on another site (an older link) is redirected to. */
export async function GET(request, context) {
  const { id } = await context.params;
  const viewer = await getViewer();
  if (!viewer) {
    return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(new URL(request.url).pathname)}`, request.url));
  }
  if (!/^[\w-]{1,64}$/.test(String(id || ""))) return new NextResponse(null, { status: 404 });

  let file = null;
  if (FIXTURES) {
    file = fxWorkshops.flatMap((w) => w.workshop_files || []).find((f) => f.id === id) || null;
  } else {
    const { data } = await createAdminClient()
      .from("workshop_files")
      .select("id, file_url, file_name, workshops!inner(status)")
      .eq("id", id)
      .maybeSingle();
    if (data && data.workshops?.status !== "draft") file = data;
  }
  if (!file) return new NextResponse(null, { status: 404 });

  const url = String(file.file_url || "");
  if (/^https?:\/\//.test(url)) return NextResponse.redirect(url);
  if (url.startsWith("/c/")) return NextResponse.redirect(new URL(url, request.url));

  const bytes = await readUpload(url);
  if (!bytes) return new NextResponse(null, { status: 404 });
  const name = String(file.file_name || "cohorts-kit.pdf").replace(/[^\w.\- ]/g, "").trim() || "cohorts-kit.pdf";
  return new NextResponse(bytes, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
