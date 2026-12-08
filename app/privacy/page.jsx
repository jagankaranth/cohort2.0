import "@/styles/design/privacy.css";
import { getViewer, publicViewer } from "@/lib/cohorts/viewer";
import { getSettings } from "@/lib/cohorts/settings";
import LegalPage from "@/components/legal/LegalPage";
import html from "@/components/legal/privacy";

export const metadata = { title: "Privacy and cookie policy", description: "What we collect when you use Cohorts, why, and what you can ask us to do with it." };

export default async function Page() {
  const [viewer, settings] = await Promise.all([getViewer(), getSettings()]);
  return <LegalPage page="privacy" html={html} viewer={viewer ? publicViewer(viewer) : null} whatsapp={settings.whatsapp} />;
}
