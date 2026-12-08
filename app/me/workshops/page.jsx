import { redirect } from "next/navigation";
import "@/styles/design/app-menu.css";
import "@/styles/design/myws.css";
import { getViewer, publicViewer } from "@/lib/cohorts/viewer";
import { listWorkshops } from "@/lib/cohorts/workshops";
import { getSettings } from "@/lib/cohorts/settings";
import MyWorkshops from "./MyWorkshops";

export const metadata = { title: "Workshops", robots: { index: false } };

/* Did this person have a spot for a workshop that has happened? Shown as "You joined live". */
function joinedLive(w) {
  return !!w.spot && (w.spot.status === "ATTENDED" || w.spot.status === "REGISTERED");
}

export default async function MyWorkshopsPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=%2Fme%2Fworkshops");
  const settings = await getSettings();
  let data = null;
  try {
    data = await listWorkshops(viewer);
  } catch (e) {
    console.error("[me/workshops] list failed:", e?.message || e);
  }
  const past = (data?.past || []).map((w) => ({ ...w, joined: joinedLive(w) }));
  return (
    <MyWorkshops
      viewer={publicViewer(viewer)}
      coming={data?.coming || []}
      past={past}
      whatsapp={settings.whatsapp}
      loadError={!data}
    />
  );
}
