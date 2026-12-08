import { redirect } from "next/navigation";
import "@/styles/design/workshops.css";
import { getViewer } from "@/lib/cohorts/viewer";
import { listWorkshops } from "@/lib/cohorts/workshops";
import { getSettings } from "@/lib/cohorts/settings";
import WorkshopsList from "./WorkshopsList";

export const metadata = {
  title: "Workshops",
  description: "Every Cohorts workshop: what’s coming up, and the recordings of the ones we’ve already taught.",
};

export default async function WorkshopsPage() {
  const viewer = await getViewer();
  // Signed in, Workshops means their own Workshops page (#upcoming / #past carry over).
  if (viewer) redirect("/me/workshops");
  const settings = await getSettings();
  let data = null;
  try {
    data = await listWorkshops(null);
  } catch (e) {
    console.error("[workshops] list failed:", e?.message || e);
  }
  return <WorkshopsList data={data} whatsapp={settings.whatsapp} />;
}
