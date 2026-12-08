import "@/styles/design/login.css";
import { getViewer } from "@/lib/cohorts/viewer";
import { listWorkshops } from "@/lib/cohorts/workshops";
import { getSettings } from "@/lib/cohorts/settings";
import { safeNext } from "@/lib/safe-next";
import { shortDate, joinNames } from "@/lib/cohorts/format";
import LoginChat from "./LoginChat";

export const metadata = { title: "Log in or sign up", robots: { index: false } };

/* login-chat-poster.html. ?next= (same site only) is where to go after.
   Modes: ?welcome (after confirming the email), ?step=questions (new Google account),
   ?step=reset (from a reset link), ?error=link|google. */
export default async function LoginPage({ searchParams }) {
  const sp = await searchParams;
  const viewer = await getViewer();
  const next = safeNext(sp.next, "");
  let mode = "start";
  if (viewer && "welcome" in sp) mode = "welcome";
  else if (viewer && sp.step === "questions") mode = "questions";
  else if (sp.step === "reset") mode = "reset";
  else if (sp.error === "link") mode = "expired";
  else if (sp.error === "google") mode = "google-error";

  const [{ whatsapp }, lists] = await Promise.all([getSettings(), listWorkshops(null).catch(() => ({ past: [] }))]);
  const past = lists.past
    .filter((w) => w.state === "past")
    .map((w) => ({ title: w.title, date: shortDate(w.start), who: w.hosts.length === 1 ? w.hosts[0].name : joinNames(w.hosts.map((h) => h.short)), len: "" }));

  // "Back to the site" returns to the public page they came from, else the home page.
  const back = next && !next.startsWith("/me") && !next.startsWith("/admin") ? next.split("#")[0] : "/";
  return <LoginChat mode={mode} next={next} back={back} past={past} whatsapp={whatsapp} name={viewer?.name || ""} email={viewer?.email || ""} />;
}
