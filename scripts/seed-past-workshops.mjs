/* Adds the two past workshops to a new, empty Supabase project:
     Cohort 03 · Build a portfolio that gets you shortlisted.  (17 Oct 2026)
     Cohort 02 · Designing product journeys with AI.            (19 Sep 2026)
   with their teachers, covers, the Cohort 02 recording, its notes PDF and its quotes.

   Matched to the design (Cohorts/website/workshop.html and app-workshops.html): the "about" text,
   what each covered, the recordings (YouTube id and length, checked in the design's README on
   3 Dec 2026) and the quotes it shows. Not added, because the README marks them as example data or
   they don't exist yet: chapters, and the design's three-PDF kit. Add those in the admin.

   The facts come from the previous app (RPS-Community/frontend/lib/community/content.js):
   titles, summaries, what was covered, dates, places, teachers, recording, notes and
   quotes. The title is split into the new design's headline + italic + tagline, and the
   covers are the new design's. Nothing invented: Cohort 03 has no recording yet, so its
   card says "Recording on its way", and neither gets the design's example chapters.

   Safe to re-run: workshops are matched by slug, teachers by email, and their teachers,
   quotes and kit are replaced each time.

   Run from cohorts-app/:  node --env-file=.env.local scripts/seed-past-workshops.mjs */

import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL || !KEY) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (in .env.local).");
  process.exit(1);
}
const sb = createClient(URL, KEY, { auth: { persistSession: false } });
const BY = "seed-past-workshops";
const D = "rockpaperscissors.studio";

/* colours as on the design's covers: Vineet sun, Vishal tomato, Nikhil mint, Vivin lilac */
const HOSTS = {
  vivin: { name: "Vivin Richard", role: "Principal Designer and Manager", title: "Principal Designer and Manager, RPS", years: 14, color: "#B9AAFF", photo_key: "vivin", email: `vivin@${D}`,
    bio: "Has mentored 10,000+ designers and builds AI-native design workflows for enterprise fintech at RPS. Thinks designers who learn to direct AI will outrun the ones who fear it." },
  vineet: { name: "Vineet Chopdekar", role: "Principal Designer", title: "Principal Designer and Manager, RPS", years: 13, color: "#FFC83D", photo_key: "vineet", email: `vineet@${D}`,
    bio: "14+ years on fintech and enterprise SaaS products people actually trust. Leads design at RPS." },
  vishal: { name: "Vishal Kumar", role: "Design Craft Lead", title: "Design Craft Lead, RPS", years: 11, color: "#FF5A36", photo_key: "vishal", email: `vishal@${D}` },
  nikhil: { name: "Nikhil Gadkar", role: "Design Craft Lead", title: "Design Craft Lead, RPS", years: 6, color: "#2BD99F", photo_key: "nikhil", email: `nikhil@${D}` },
};

const WORKSHOPS = [
  {
    row: {
      slug: "shortlist-ready-portfolio", status: "active", hidden: false, cohort_label: "Cohort 03",
      title: "Build a portfolio that gets you shortlisted.", title_italic: "shortlisted.", tagline: "Not just admired.",
      summary: "How people who hire review a portfolio, and how to build yours so it gets shortlisted: which projects to lead with, how to tell each case study, and how AI tools can speed up the build. It ended with questions from people watching live.",
      pitch: "Your portfolio is your first round of interview. Make it count.",
      description: [
        "Most portfolios get admired and then closed. The people hiring look at hundreds of them, and the ones that make the shortlist are not the prettiest — they are the ones that make the case for the designer fastest.",
        "In this session, four senior designers from RPS walk through what a shortlist-ready UX/UI portfolio actually looks like: which projects to lead with, how to tell a case study so the decisions show, and what gets a portfolio passed over in the first minute.",
        "Then we put AI to work on the slow parts — structuring case studies, tightening the writing and building the pages — so the time goes into the thinking, not the formatting.",
      ],
      who_its_for: [
        "You’re a student or fresher putting your first portfolio together and not sure what goes in it",
        "You’ve been applying and hearing nothing back, and want to know what a reviewer sees",
        "You’re a working designer whose portfolio is a few years and a few projects out of date",
        "You want to use AI to speed up the portfolio work without it reading like everyone else’s",
      ],
      curriculum_title: "What’s in it for you?",
      curriculum: ["Which projects to lead with", "How to tell a case study so people read it", "Using AI tools to build your portfolio faster", "Answers to questions from people watching live"],
      date_time: "2026-10-17T15:00:00+05:30", duration_mins: 120, capacity: 45,
      banner_url: "/c/covers/cohort-03-cover.jpg", recording_url: "https://youtu.be/V5pBkOb08NY", recording_mins: 146, chapters: [],
      published_at: "2026-09-28T12:00:00+05:30",
    },
    // the order and colours of the design's cover
    hosts: [["vineet", "#FFC83D"], ["vishal", "#FF5A36"], ["nikhil", "#2BD99F"], ["vivin", "#B9AAFF"]],
    quotes: [
      ["Abdul Baseer", "Cohort 01", "Real examples. Not toy ones.", true],
      ["Harshit Sinha", "Student · Cohort 02", "This was the best session.", true],
    ],
    files: [],
  },
  {
    row: {
      slug: "design-products-with-ai", status: "active", hidden: false, cohort_label: "Cohort 02",
      title: "Designing product journeys with AI.", title_italic: "with AI.", tagline: "Not just websites.",
      summary: "How to design a product with AI and keep it consistent with a design system: from journey maps and user flows to screens ready to build, giving the AI your real design files and tokens, and handing over from Figma to HTML.",
      description: [
        "Building a website with AI is easy. Building a consistent product flow with AI is not. This session is about the gap between design intent and what actually ships — a complete pipeline where AI understands a design system and generates consistent, production-ready screens, turning weeks in design tools into minutes without losing design system integrity or the real-world edge cases.",
        "The problem: design output today looks generic. Design systems are documented, but never truly understood by the tools we use. Designers spend weeks in Figma on screens, components, variants and states — and even with the best system, scaling that work is slow, inconsistent and error-prone.",
        "The solution: an AI-native design pipeline. Instead of describing a design system through documentation, you feed the AI the actual artifacts: user journey maps, screenshots, user flows, the real UX patterns already in your product, and your design system’s constraints and tokens.",
        "What happens next: the AI understands your design language at a semantic level. It generates screens that carry your design system automatically. You get production-ready output in minutes, not weeks.",
      ],
      recap: [
        "Building a website with AI is easy. Building a consistent product flow with AI is not. This session closed that gap: a pipeline where AI understands a design system and generates consistent, production-ready screens.",
        "The solution: stop describing the system in documentation and feed the AI the real artifacts — journey maps, user flows, the UX patterns already in your product, its tokens and constraints. Output that carries your design system, in minutes, not weeks.",
      ],
      who_its_for: [
        "You’re a student or fresher who’s never had a real design brief, system or user story — and you want to see how real products are actually built",
        "You’re a product designer wondering why AI design tools spit out generic UIs that don’t match your brand or system",
        "You have a design system AI keeps ignoring, because the tool doesn’t understand constraints the way a designer does",
        "You got generic output from an AI agent, closed the tab, and want to know what actually went wrong",
      ],
      curriculum: ["From journey maps and user flows to screens", "Giving the AI your real design files and tokens", "Keeping every screen consistent with the design system", "Handing over from Figma to HTML"],
      date_time: "2026-09-19T15:00:00+05:30", duration_mins: 120, capacity: 45,
      banner_url: "/c/covers/cohort-02-cover.jpg",
      meet_link: "https://meet.google.com/dfb-caiq-ciq", dial_number: "+1 470-268-2152", dial_pin: "411 984 325#",
      recording_url: "https://youtu.be/WytaYAW3lPE", recording_mins: 101, chapters: [],
      published_at: "2026-08-30T12:00:00+05:30",
    },
    hosts: [["vivin", "#B9AAFF"]],
    // The four the design shows. The other quotes the previous site had from the Session 2 feedback
    // form (kept here, not shown): T. Mehajabeen, Kanika Yadav, Navya Gupta, Sachin Ballari, Jeyanthi K M.
    quotes: [
      ["Bharati Kamble", "Working professional · Cohort 02", "Learning how to effectively prompt and integrate AI tools into the product design workflow.", true],
      ["Dheena Dhayalan R", "Student · Cohort 01", "I finally learned how to use prompts the right way.", true],
      ["Rohan Das", "Student · Cohort 02", "The whole AI and design system pipeline.", true],
      ["Anushka Bennur", "Cohort 01", "Better prompting and better references. That’s what gets you a refined output.", true],
    ],
    files: [
      { title: "The workshop notes", line: "The three-layer design system and the live Figma-to-screen build", pages: 18,
        from: "../RPS-Community/frontend/public/assets/resources/rps-cohort-02-workshop-notes.pdf",
        key: "resources/rps-cohort-02-workshop-notes.pdf", file_name: "RPS-Cohort-02-Workshop-Notes.pdf" },
    ],
  },
];

const must = (r, what) => { if (r.error) throw new Error(`${what}: ${r.error.message}`); return r.data; };

/* teachers, by email */
const hostId = {};
for (const [k, h] of Object.entries(HOSTS)) {
  const found = must(await sb.from("hosts").select("id").eq("email", h.email).maybeSingle(), `find ${h.name}`);
  const row = { ...h, updated_by: BY };
  const saved = found
    ? must(await sb.from("hosts").update(row).eq("id", found.id).select("id").single(), `update ${h.name}`)
    : must(await sb.from("hosts").insert({ ...row, created_by: BY }).select("id").single(), `add ${h.name}`);
  hostId[k] = saved.id;
  console.log(found ? "updated" : "added  ", "teacher ", h.name);
}

/* the private bucket kit files live in (lib/uploads.js makes the same one) */
{
  const { error } = await sb.storage.getBucket("uploads");
  if (error) must(await sb.storage.createBucket("uploads", { public: false }), "make the uploads bucket");
}

for (const w of WORKSHOPS) {
  const found = must(await sb.from("workshops").select("id").eq("slug", w.row.slug).maybeSingle(), `find ${w.row.slug}`);
  const row = { ...w.row, updated_by: BY };
  const saved = found
    ? must(await sb.from("workshops").update(row).eq("id", found.id).select("id").single(), `update ${w.row.slug}`)
    : must(await sb.from("workshops").insert({ ...row, created_by: BY }).select("id").single(), `add ${w.row.slug}`);
  const id = saved.id;

  must(await sb.from("workshop_hosts").delete().eq("workshop_id", id), "clear teachers");
  must(await sb.from("workshop_hosts").insert(w.hosts.map(([k], i) => ({ workshop_id: id, host_id: hostId[k], position: i }))), "link teachers");

  must(await sb.from("workshop_testimonials").delete().eq("workshop_id", id), "clear quotes");
  if (w.quotes.length) must(await sb.from("workshop_testimonials").insert(w.quotes.map(([name, role, quote, featured], i) => ({ workshop_id: id, position: i, name, role, quote, featured, created_by: BY }))), "add quotes");

  must(await sb.from("workshop_files").delete().eq("workshop_id", id), "clear kit");
  for (const [i, f] of w.files.entries()) {
    const bytes = readFileSync(new globalThis.URL(f.from, new globalThis.URL("../", import.meta.url)));
    must(await sb.storage.from("uploads").upload(f.key, bytes, { contentType: "application/pdf", upsert: true }), `upload ${f.file_name}`);
    must(await sb.from("workshop_files").insert({ workshop_id: id, position: i, title: f.title, line: f.line, file_url: `/uploads/${f.key}`, file_name: f.file_name, size_bytes: bytes.length, pages: f.pages, created_by: BY }), "add kit file");
  }

  console.log(found ? "updated" : "added  ", "workshop", w.row.slug, `· ${w.hosts.length} teacher(s), ${w.quotes.length} quote(s), ${w.files.length} kit file(s)`);
}
console.log("Done.");
