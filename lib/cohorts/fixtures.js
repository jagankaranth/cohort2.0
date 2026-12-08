import "server-only";

/* Example data for running the site without Supabase (local development only).

   Turn on with COHORTS_FIXTURES=1 in .env.local. Ignored in production builds.
   Who is signed in comes from the cohorts-fx-as cookie, set by /api/dev/as?u=…
     guest (signed out) · member · google · new · admin
   The data is the design handoff's example data (Cohorts/website, Cohort-Admin/admin).
   Changes (spots saved, admin edits) live in this server process's memory and are
   lost on restart. */

export const FIXTURES = process.env.COHORTS_FIXTURES === "1" && process.env.NODE_ENV !== "production";

const DOMAIN = "rockpaperscissors.studio";

const H = (id, name, role, color, key, email) => ({ id, name, role, title: role, color, photo_key: key, email, photo_url: null, portrait_url: null });

export const hosts = [
  H("h-vivin", "Vivin Richard", "Principal Designer and Manager", "#FFC83D", "vivin", `vivin@${DOMAIN}`),
  H("h-vineet", "Vineet Chopdekar", "Principal Designer", "#FF5A36", "vineet", `vineet@${DOMAIN}`),
  H("h-vishal", "Vishal Kumar", "Design Craft Lead", "#B9AAFF", "vishal", `vishal@${DOMAIN}`),
  H("h-nikhil", "Nikhil Gadkar", "Design Craft Lead", "#2BD99F", "nikhil", `nikhil@${DOMAIN}`),
  H("h-rajashree", "Rajashree", "Creative Head", "#B9AAFF", "rajashree", `rajashree@${DOMAIN}`),
  H("h-avni", "Avni", "Associate HR", "#2BD99F", "avni", `avni@${DOMAIN}`),
  H("h-dheena", "Dheena", "Forward Deployed Designer", "#FFC83D", "dheena", `dheena@${DOMAIN}`),
];
const byKey = (k) => hosts.find((h) => h.photo_key === k);
const link = (keys, colors) => keys.map((k, i) => ({ position: i, hosts: { ...byKey(k), color: colors?.[i] || byKey(k).color } }));
const kit = (n) => [
  { id: `${n}-brief`, position: 0, title: "Brief", line: "The task we worked on, on one page", file_url: "/c/brand/cohorts-logo-primary.pdf", file_name: `${n}-brief.pdf`, size_bytes: 420000 },
  { id: `${n}-guide`, position: 1, title: "Guide", line: "The steps from the workshop, written down", file_url: "/c/brand/cohorts-logo-primary.pdf", file_name: `${n}-guide.pdf`, size_bytes: 1830000 },
  { id: `${n}-prompts`, position: 2, title: "Prompts", line: "The prompts we used, ready to copy", file_url: "/c/brand/cohorts-logo-primary.pdf", file_name: `${n}-prompts.pdf`, size_bytes: 96000 },
];

export const workshops = [
  {
    id: "w-u1", slug: "write-case-studies", status: "active", hidden: false, cohort_label: "Cohort 04",
    title: "Write case studies people finish reading.", title_italic: "finish reading.", tagline: "Not just skim.", poster_lines: ["Write case", "studies people", "finish reading."],
    summary: "Most people skim a case study and move on. Vineet and Vishal show how to write one that people read to the end, so the work you did gets seen.",
    curriculum: ["How to start a case study so people keep reading", "What to keep from your process, and what to cut", "How to show the decisions you made, and why you made them", "How to end with what changed because of your work"],
    date_time: "2026-12-13T19:00:00+05:30", duration_mins: 120, capacity: 100, banner_url: "/c/covers/cohort-04-cover.jpg",
    meet_link: "https://meet.google.com/abc-defg-hij", dial_number: "", dial_pin: "", recording_url: "", recording_mins: null, chapters: [],
    workshop_hosts: link(["vineet", "vishal"], ["#FFC83D", "#FF5A36"]), workshop_testimonials: [], workshop_files: [], created_at: "2026-11-24",
  },
  {
    id: "w-w1", slug: "shortlist-ready-portfolio", status: "active", hidden: false, cohort_label: "Cohort 03",
    title: "Build a portfolio that gets you shortlisted.", title_italic: "shortlisted.", tagline: "Not just admired.", poster_lines: ["Build a portfolio", "that gets you", "shortlisted."],
    summary: "How people who hire review a portfolio, and how to build yours so it gets shortlisted: which projects to lead with, how to tell each case study, and how AI tools can speed up the build. It ended with questions from people watching live.",
    curriculum: ["Which projects to lead with", "How to tell a case study so people read it", "Using AI tools to build your portfolio faster", "Answers to questions from people watching live"],
    date_time: "2026-10-17T12:00:00+05:30", duration_mins: 150, capacity: 100, banner_url: "/c/covers/cohort-03-cover.jpg",
    meet_link: "https://meet.google.com/xqe-hpzk-wvr", dial_number: "+1 470-273-8455", dial_pin: "712 004 381#",
    recording_url: "V5pBkOb08NY", recording_mins: 146,
    chapters: [{ t: "0:00", title: "What people who hire look at first" }, { t: "6:40", title: "Choosing which projects to show" }, { t: "15:10", title: "Opening a case study with the problem" }, { t: "24:30", title: "Saying which parts were yours" }, { t: "33:05", title: "Putting a number on the result" }, { t: "41:20", title: "Questions from people watching live" }],
    workshop_hosts: link(["vineet", "vishal", "nikhil", "vivin"], ["#FFC83D", "#FF5A36", "#2BD99F", "#B9AAFF"]),
    workshop_testimonials: [
      { position: 0, quote: "Real examples. Not toy ones.", name: "Abdul Baseer", role: "Cohort 01", featured: false },
      { position: 1, quote: "This was the best session.", name: "Harshit Sinha", role: "Student · Cohort 02", featured: false },
    ],
    workshop_files: kit("cohort-03"), created_at: "2026-09-28",
  },
  {
    id: "w-w2", slug: "design-products-with-ai", status: "active", hidden: false, cohort_label: "Cohort 02",
    title: "Designing product journeys with AI.", title_italic: "with AI.", tagline: "Not just websites.", poster_lines: ["Designing product", "journeys with AI."],
    summary: "How to design a product with AI and keep it consistent with a design system: from journey maps and user flows to screens ready to build, giving the AI your real design files and tokens, and handing over from Figma to HTML.",
    curriculum: ["From journey maps and user flows to screens", "Giving the AI your real design files and tokens", "Keeping every screen consistent with the design system", "Handing over from Figma to HTML"],
    date_time: "2026-09-19T12:00:00+05:30", duration_mins: 120, capacity: 100, banner_url: "/c/covers/cohort-02-cover.jpg",
    meet_link: "", dial_number: "", dial_pin: "", recording_url: "WytaYAW3lPE", recording_mins: 101, chapters: [],
    workshop_hosts: link(["vivin"], ["#B9AAFF"]),
    workshop_testimonials: [
      { position: 0, quote: "Learning how to effectively prompt and integrate AI tools into the product design workflow.", name: "Bharati Kamble", role: "Working professional · Cohort 02", featured: false },
      { position: 1, quote: "I finally learned how to use prompts the right way.", name: "Dheena Dhayalan R", role: "Student · Cohort 01", featured: false },
      { position: 2, quote: "The whole AI and design system pipeline.", name: "Rohan Das", role: "Student · Cohort 02", featured: false },
      { position: 3, quote: "Better prompting and better references. That’s what gets you a refined output.", name: "Anushka Bennur", role: "Cohort 01", featured: false },
    ],
    workshop_files: kit("cohort-02"), created_at: "2026-08-30",
  },
];

/* People who can be signed in. */
export const people = {
  member: { id: "u-member", email: "ananya.rao@gmail.com", name: "Ananya Rao", via: "email", occupation: "Fresher", organisation: "NID Bengaluru", joined: "2026-10-12", notify: false, whatsapp: "+91 98765 43210" },
  google: { id: "u-google", email: "kabir.mehta@gmail.com", name: "Kabir Mehta", via: "google", occupation: "Student", organisation: "Srishti Manipal", joined: "2026-10-02", notify: true, whatsapp: "" },
  new: { id: "u-new", email: "riya.new@gmail.com", name: "Riya Sen", via: "email", occupation: "Working professional", organisation: "Zoho", joined: "2026-12-07", notify: false, whatsapp: "" },
  admin: { id: "u-admin", email: `nikhil@${DOMAIN}`, name: "Nikhil Gadkar", via: "google", occupation: "", organisation: "rockpaperscissors", joined: "2026-08-02", notify: false, whatsapp: "", isAdmin: true },
};

/* In-memory state for the dev server. */
const g = globalThis;
g.__cohortsFx ||= {
  spots: { "write-case-studies": 62, "shortlist-ready-portfolio": 84, "design-products-with-ai": 71 },
  mine: { "u-member": { "shortlist-ready-portfolio": { workshop_slug: "shortlist-ready-portfolio", status: "ATTENDED", whatsapp: "+91 98765 43210", created_at: "2026-10-10" } } },
  profiles: {},
  settings: { whatsapp: "https://chat.whatsapp.com/DTkop0ZD0FH8oAEpVsFTIP" },
};
export const store = g.__cohortsFx;

export function fxViewer(who) {
  const p = people[who];
  if (!p) return null;
  const edits = store.profiles[p.id] || {};
  const v = { ...p, ...edits };
  return {
    user: { id: v.id, email: v.email },
    id: v.id,
    email: v.email,
    name: v.name,
    profile: { occupation: v.occupation, organisation: v.organisation, notify_new_workshops: v.notify, last_whatsapp: v.whatsapp },
    via: v.via,
    joined: v.joined,
    isAdmin: !!v.isAdmin,
    isNew: who === "new",
  };
}
