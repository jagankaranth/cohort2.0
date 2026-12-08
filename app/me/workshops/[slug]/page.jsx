import { notFound, redirect } from "next/navigation";
import "@/styles/design/app-menu.css";
import "@/styles/design/myws.css";
import { getViewer, publicViewer } from "@/lib/cohorts/viewer";
import { listWorkshops } from "@/lib/cohorts/workshops";
import { getSettings } from "@/lib/cohorts/settings";
import MyWorkshop from "./MyWorkshop";
import MissingWorkshop from "./MissingWorkshop";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const data = await listWorkshops(null).catch(() => null);
  const w = data?.past.find((x) => x.slug === slug);
  return { title: w ? `${w.title.replace(/\.$/, "")} · Workshops` : "Workshop not found", robots: { index: false } };
}

/* One past workshop, signed in. Upcoming and cancelled ones live on the public page. */
export default async function MyWorkshopPage({ params }) {
  const { slug } = await params;
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(`/me/workshops/${slug}`)}`);
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) notFound();

  const [data, settings] = await Promise.all([listWorkshops(viewer), getSettings()]);
  const w = data.past.find((x) => x.slug === slug);
  if (!w) {
    if (data.coming.some((x) => x.slug === slug)) redirect(`/workshops/${slug}`);
    return <MissingWorkshop viewer={publicViewer(viewer)} />;
  }
  const joined = (x) => !!x.spot && (x.spot.status === "ATTENDED" || x.spot.status === "REGISTERED");
  const others = data.past.filter((x) => x.slug !== slug && x.state === "past").slice(0, 3);
  return (
    <MyWorkshop
      viewer={publicViewer(viewer)}
      w={{ ...w, joined: joined(w) }}
      next={data.coming.find((x) => x.state !== "cancelled") || null}
      others={others}
      total={data.past.length}
      whatsapp={settings.whatsapp}
    />
  );
}
