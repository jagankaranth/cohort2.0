import { redirect } from "next/navigation";
import "@/styles/design/app-menu.css";
import "@/styles/design/account.css";
import { getViewer, publicViewer } from "@/lib/cohorts/viewer";
import { listWorkshops } from "@/lib/cohorts/workshops";
import { getSettings } from "@/lib/cohorts/settings";
import AccountPage from "./AccountPage";

export const metadata = { title: "Your account", robots: { index: false } };

export default async function MyAccount() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=%2Fme%2Faccount");
  const [settings, data] = await Promise.all([getSettings(), listWorkshops(viewer).catch(() => null)]);
  // spots still to come, for the delete dialog's list
  const spots = (data?.coming || []).filter((w) => w.spot?.saved).length;
  return <AccountPage viewer={publicViewer(viewer)} joined={viewer.joined} whatsapp={settings.whatsapp} spots={spots} />;
}
