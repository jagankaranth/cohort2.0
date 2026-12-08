import "@/styles/design/home.css";
import { getViewer, publicViewer } from "@/lib/cohorts/viewer";
import { listWorkshops } from "@/lib/cohorts/workshops";
import { getSettings } from "@/lib/cohorts/settings";
import HomePage from "./HomePage";

export const metadata = {
  title: { absolute: "Cohorts · Live design workshops by rockpaperscissors" },
};

/* What people wrote, from the design, for when the workshops have fewer quotes of their own. */
const SAID = [
  { text: "Claude’s design methods, broken down step by step. That’s what made it click.", name: "Ritika", who: "Cohort 01", color: "cream" },
  { text: "Real examples. Not toy ones.", name: "Abdul Baseer", who: "Cohort 01", color: "grape", big: true },
  { text: "Learning how to effectively prompt and integrate AI tools into the product design workflow.", name: "Bharati Kamble", who: "Working professional · Cohort 02", color: "sun" },
  { text: "I finally learned how to use prompts the right way.", name: "Dheena Dhayalan R", who: "Student · Cohort 01", color: "cream" },
  { text: "The whole AI and design system pipeline.", name: "Rohan Das", who: "Student · Cohort 02", color: "lilac" },
  { text: "Better prompting and better references. That’s what gets you a refined output.", name: "Anushka Bennur", who: "Cohort 01", color: "tom" },
  { text: "This was the best session.", name: "Harshit Sinha", who: "Student · Cohort 02", color: "cream", big: true },
];
const SAID_COLORS = ["cream", "grape", "sun", "cream", "lilac", "tom", "cream", "mint"];

export default async function Home() {
  const [viewer, settings] = await Promise.all([getViewer(), getSettings()]);
  let data = { coming: [], past: [] };
  try {
    data = await listWorkshops(viewer);
  } catch (e) {
    console.error("[home] workshops failed:", e?.message || e);
  }
  const next = data.coming.find((w) => w.state !== "cancelled") || null;

  // the quotes from past workshops, newest workshop first; the design's own if there are too few
  const seen = new Set();
  const own = data.past
    .flatMap((w) => w.said)
    .filter((q) => q.text && !seen.has(q.text) && seen.add(q.text))
    .slice(0, 9)
    .map((q, i) => ({ ...q, color: SAID_COLORS[i % SAID_COLORS.length], big: q.text.length < 34 }));
  const said = own.length >= 5 ? own : SAID;

  return (
    <HomePage
      viewer={viewer ? publicViewer(viewer) : null}
      whatsapp={settings.whatsapp}
      next={next}
      past={data.past.slice(0, 2)}
      said={said}
    />
  );
}
