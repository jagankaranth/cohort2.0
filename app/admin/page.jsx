import { redirect } from "next/navigation";
import "@/styles/design/admin-app-menu.css";
import "@/styles/design/admin-dropdown.css";
import "@/styles/design/admin.css";
import { getViewer } from "@/lib/cohorts/viewer";
import { loadAdminData } from "@/lib/cohorts/admin-data";
import { siteOrigin } from "@/lib/site-url";
import AdminApp from "./AdminApp";

export const metadata = { title: "Admin", robots: { index: false, follow: false } };

/* The admin (Cohort-Admin/admin/admin.html). Signed out: log in first, then come back here.
   Signed in but not on the admin list: the design's "This page is for the Cohorts team", and no data at all
   reaches the browser. On the list: everything, read on the server (lib/cohorts/admin-data.js). */
export default async function AdminPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=%2Fadmin");
  if (!viewer.isAdmin) return <AdminApp gate me={viewer.email} meName={viewer.name} />;

  let data = null;
  try {
    data = await loadAdminData();
  } catch (e) {
    console.error("[admin] load failed:", e?.message || e);
  }
  return <AdminApp me={viewer.email} meName={viewer.name} data={data} loadError={!data} site={siteOrigin("https://cohorts.rockpaperscissors.studio")} />;
}
