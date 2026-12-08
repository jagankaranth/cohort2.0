# Cohorts (RPS) — website, member area and admin

The rebranded Cohorts site by rockpaperscissors: the public site, the member area ("My workshops",
"Your account") and the admin. Next.js (App Router) + React 18 + Supabase (auth, Postgres, storage).

> **Read `AGENTS.md` first.** This project uses a Next.js version with breaking changes. Check
> `node_modules/next/dist/docs/` before writing Next.js code from memory.

This file is the handoff. It covers how to run the project, how it is built, what is finished,
and what is still open before and after UAT.

---

## 1. Run it

```bash
npm install
cp .env.example .env.local      # then fill it in (section 3)
npm run dev                     # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build and serve (passes today) |

**Test-data mode (no database needed).** Set `COHORTS_FIXTURES=1` in `.env.local` (or on the command
line). The app then serves three example workshops from `lib/cohorts/fixtures.js` and lets you choose
who is signed in:

```
/api/dev/as?u=guest|member|google|new|admin&next=/workshops
```

It is ignored in production builds. With `COHORTS_FIXTURES=0` the app talks to the real Supabase
project in `.env.local`. **Check this value before judging what you see**: it was `0` while the
database was being checked, which is why pages showed live data.

## 2. How it is built

The visual design comes from two prototype repos that sit next to this one (not part of this repo):

- `Cohorts/website` — public site and member pages (static HTML/CSS/JS)
- `Cohort-Admin/admin` — the admin (one hash-routed page)

This app keeps the prototypes' markup and CSS and replaces their fake data (localStorage) with the
database. That keeps the pages pixel-faithful and lets future design handoffs be diffed.

| Area | Where | Notes |
|---|---|---|
| Pages | `app/` | `/`, `/workshops`, `/workshops/[slug]`, `/login`, `/me/workshops`, `/me/workshops/[slug]`, `/me/account`, `/admin`, `/terms`, `/privacy`, 404 |
| Design CSS | `styles/design/*.css` | **Generated** from the prototypes by `scripts/design/scope-css.mjs`, scoped under `.pg-<page>`. Don't hand-edit; change the generator or fix at the source. |
| Home animation | `components/home/engine.js` | GSAP + Lenis scroll story, from the prototype |
| Sign-in chat | `components/login/chatEngine.js` | The login/sign-up "chat" |
| Admin | `components/admin/engine.js` | The admin SPA, plus server actions in `app/admin/actions.js` |
| Site shell | `components/site/*`, `components/app/*` | Top bar, menus, footer, My-workshops shell |
| Data layer | `lib/cohorts/*` | Workshops, viewer, settings, admin data, emails, fixtures |
| API routes | `app/api/*` | Auth (signup, password, Google, reset, lookup, signout), kit download, payments (not in this release) |
| Database | `supabase/*.sql` | See section 4 |
| Security | `next.config.js`, `middleware.js`, `lib/supabase/*` | CSP and headers, route guard, RLS. `SECURITY.md` predates this release; the model still applies but its route names are old. |

**Two CSS gotchas already fixed — keep them in mind.** (1) Scoping turns the prototype's `*{padding:0}`
reset into `.pg-x *`, which then beats single-class rules; the generator now emits `:where(.pg-x) *`.
(2) Shared menu CSS (`app-menu.css`, `admin-app-menu.css`) must be imported **before** the page CSS,
as the prototypes load it. Both caused real visual bugs.

Legacy code from the previous app is still in the tree (`_legacy/`, `lib/dc.js`, `lib/community`,
`lib/review`, `lib/payments`, `lib/seats.js`, `components/community`). None of it is used by the new
pages. Safe to remove once UAT passes; the review and payments code is for a later release.

## 3. Environment variables

See `.env.example`. Needed for UAT:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase project |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only. Never expose to the browser |
| `NEXT_PUBLIC_SITE_URL` | Public URL of the deployment (links in emails, auth redirects) |
| `RESEND_API_KEY` **or** `GMAIL_USER` + `GMAIL_APP_PASSWORD` (+ `GMAIL_FROM_NAME`, `MAIL_FROM`, `MAIL_REPLY_TO`) | Workshop emails |
| `ADMIN_EMAILS` | Bootstrap admin list, used while the `admins` table is empty |
| `UPLOAD_DIR` | Where admin uploads live when not using Supabase Storage |
| `SHEETS_WEBHOOK_URL`, `SHEETS_WEBHOOK_SECRET` | Optional registrations mirror to Google Sheets |
| `COHORTS_FIXTURES` | `1` = test data, `0`/unset = real database |

Razorpay and auditor variables are for portfolio review and 1:1 bookings, which are not in this release.
Email and Supabase auth setup is written up in `docs/SETUP-EMAIL-AND-SUPABASE.md`.
**`.env.local` is git-ignored. Never commit real keys.**

## 4. Database

Project: the Supabase project in `.env.local`.

- **New, empty project:** run `supabase/setup-new-project.sql` once (everything below, in order), then
  `supabase/v3-admin.sql`, then `supabase/poster-lines.sql`.
- **Existing project** (the current one): run, in this order, whatever it doesn't have yet:
  `v2.sql` → `v3-admin.sql` → **`poster-lines.sql`**. All are safe to re-run.

**`poster-lines.sql` has not been run yet on the existing project.** It adds `workshops.poster_lines`
(hand-set title line breaks on cards) and fills in the two past workshops. The code tolerates the
column being missing (it falls back to automatic wrapping and the admin saves everything else), but
the line breaks only appear after it is run.

Seed data: `node --env-file=.env.local scripts/seed-past-workshops.mjs` (safe to re-run). It sets up
the two past workshops to match the design: teachers, covers, "about" text, what each covered,
recordings (YouTube ids and lengths), quotes and the Cohort 02 notes PDF. **It has already been run
against the project in `.env.local`.** `scripts/backfill-sheet.mjs` copies existing sign-ups into
Google Sheets.

### Content that is real vs placeholder

| Item | State |
|---|---|
| Both recordings (Cohort 03 `V5pBkOb08NY`, 2 h 26; Cohort 02 `WytaYAW3lPE`, 1 h 41) | Real |
| "About", "What it covered", quotes | Match the design |
| **Chapters** | **None entered.** The design's chapter lists are example data. Add real ones in the admin (Workshops → a workshop → Recording) |
| **Cohort 03 kit** | **Empty.** The live site has a 30-page "Shortlist Playbook" PDF that wasn't available to upload. Add it in the admin |
| Cohort 02 kit | One PDF, "The workshop notes". The design shows three PDFs (brief, guide, prompts); the live site shows one. Confirm with the team |
| `write-case-studies` | Exists in test data only, as an upcoming-workshop example. Not in the database |
| Third past workshop ("Ship client-ready websites", 1 Aug 2026) | Deliberately not shown (decision: two) |

## 5. Features: what is built

Checked against the integration plan (`INTEGRATION-REVIEW.md` in the parent folder).

| Area | Status |
|---|---|
| Public pages: home, workshops, workshop detail (past, upcoming, cancelled, ended, full), legal, 404 | Built, match the design |
| Sign in / sign up chat: email + password, Google, forgot/reset password, account lookup | Built |
| Member: save and cancel a spot (capacity enforced in one locked database call, `take_spot`), My workshops, recording and kit gated behind an account, calendar file | Built |
| Member: Your account (name, occupation, college/company, email-me-on-new-workshop, change password, sign out, delete account) | Built. Delete uses `auth.admin.deleteUser` |
| Admin: overview, workshops (draft/publish/cancel, preview, people, email everyone), members, team, settings (admins, WhatsApp link) | Built. Publish requires title, date/time, host, summary, Meet link and cover |
| Emails: spot saved, new workshop (sent once at publish), workshop cancelled, broadcast from the admin | Built (`lib/cohorts/emails.js`) |
| Uploads (covers, kit PDFs) to private Supabase Storage, served through `/uploads` and `/api/kit/[id]` | Built |
| Title line breaks per workshop (`poster_lines`) | Built; needs `poster-lines.sql` |
| **Day-before reminder (email + WhatsApp) with the Meet link** | **Not built.** `reminderEmail()` exists but nothing calls it. Needs a scheduled job (for example a cron hitting `/api/cron/reminders`) and, for WhatsApp, a provider (WhatsApp Business API via Gupshup, Interakt or Twilio) |
| Portfolio review, 1:1 sessions, payments | Out of this release (shown as "Coming soon"). Code is in `lib/review`, `lib/payments` |

Not yet exercised against a real mailbox or real sign-ups in this handoff: the email sends, Google
sign-in and the admin save flows were read and run in test-data mode, but **should be tested end to
end on UAT** (section 7). The database currently has zero sign-ups.

## 6. Visual QA

`scripts/qa/visual-compare.mjs` screenshots each page of this app next to its prototype at 390, 768
and 1440 wide and prints a pixel-diff %. Setup is in the file's header. As of handoff, with the same
data on both sides, nearly every page is under 2% difference at all three sizes. Remaining
differences are data-driven (admin example numbers, the kit list, "Afterwards" step on upcoming
workshops that have no kit files, title line breaks until `poster-lines.sql` is run).

## 7. UAT checklist

1. Fill the environment variables on the host; set `NEXT_PUBLIC_SITE_URL` to the UAT URL and
   `COHORTS_FIXTURES=0`.
2. Run the SQL in section 4 (`poster-lines.sql` is the one outstanding).
3. In Supabase → Authentication, add the UAT URL to Site URL and redirect URLs; set up the Google
   provider and the sending mailbox (`docs/SETUP-EMAIL-AND-SUPABASE.md`).
4. Sign in as an admin (`ADMIN_EMAILS` or the `admins` table, confirmed email). Add chapters and the
   Cohort 03 kit PDF; set the WhatsApp link in Settings.
5. Walk the flows with a real account: sign up, save a spot (check the email), cancel, delete
   account; as admin: create a draft, publish (announcement email goes out once), email everyone,
   cancel a workshop.
6. Decide the reminder job (section 5) and the kit contents (section 4).
7. Remove the legacy folders listed in section 2 when comfortable.

## 8. Git

`main` is the working branch. `package-lock.json` is committed so installs are reproducible.
