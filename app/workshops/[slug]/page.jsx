import { redirect } from "next/navigation";
import "@/styles/design/workshop.css";
import { getViewer, publicViewer } from "@/lib/cohorts/viewer";
import { getWorkshop, listWorkshops } from "@/lib/cohorts/workshops";
import { getSettings } from "@/lib/cohorts/settings";
import WorkshopView from "./WorkshopView";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const w = await getWorkshop(slug, null).catch(() => null);
  if (!w) return { title: "Workshop not found" };
  return {
    title: w.title.replace(/\.$/, ""),
    description: w.about,
    openGraph: { title: w.title, description: w.about, images: w.cover ? [{ url: w.cover }] : undefined },
  };
}

export default async function WorkshopPage({ params }) {
  const { slug } = await params;
  const viewer = await getViewer();
  const w = await getWorkshop(slug, viewer).catch((e) => {
    console.error("[workshop]", e?.message || e);
    return null;
  });
  // A workshop that has happened opens in the member's Workshops page, with the recording and the kit.
  if (w && viewer && (w.state === "past" || w.state === "ended")) redirect(`/me/workshops/${w.slug}`);

  const [{ whatsapp }, lists] = await Promise.all([getSettings(), listWorkshops(viewer).catch(() => ({ coming: [], past: [] }))]);
  return <WorkshopView w={w} viewer={publicViewer(viewer)} whatsapp={whatsapp} past={lists.past} next={lists.coming.find((x) => x.state === "upcoming" && x.slug !== slug) || null} />;
}
