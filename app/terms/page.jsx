import "@/styles/design/terms.css";
import { getViewer, publicViewer } from "@/lib/cohorts/viewer";
import { getSettings } from "@/lib/cohorts/settings";
import LegalPage from "@/components/legal/LegalPage";
import html from "@/components/legal/terms";

export const metadata = { title: "Terms and conditions", description: "The terms for this site and for joining a Cohorts workshop." };

export default async function Page() {
  const [viewer, settings] = await Promise.all([getViewer(), getSettings()]);
  return <LegalPage page="terms" html={html} viewer={viewer ? publicViewer(viewer) : null} whatsapp={settings.whatsapp} />;
}
