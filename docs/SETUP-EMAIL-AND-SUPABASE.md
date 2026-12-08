# Setting up email and Supabase for Cohorts

Two things send email, and both should use the same Google Workspace mailbox
(for example `cohorts@rockpaperscissors.studio`):

- **Supabase** sends the account emails: confirm your email, and reset your password.
- **The site itself** sends the workshop emails: spot saved, new workshop, workshop
  cancelled, the day-before reminder with the Meet link, and messages from the admin panel.

Supabase project: `https://uqkiunnnlllzlyixaeic.supabase.co`

---

## 1. Gmail: an app password for the sending mailbox

1. Sign in to Google as the mailbox that will send (e.g. `cohorts@rockpaperscissors.studio`).
2. Turn on **2-Step Verification** for it (myaccount.google.com → Security).
   If it's greyed out, a Workspace admin has to allow 2-Step Verification and app
   passwords for the domain first (admin.google.com → Security → Authentication).
3. Go to **myaccount.google.com/apppasswords**, create one named `Cohorts site`,
   and copy the 16-letter password. It's shown once.

You now have two values: the mailbox address and the app password. Both go to
Supabase (step 2) and to the site (step 3).

---

## 2. Supabase dashboard

### 2a. Send account emails from the mailbox
**Authentication → Emails → SMTP Settings** → turn on **Enable custom SMTP**:

| Field | Value |
|---|---|
| Sender email | `cohorts@rockpaperscissors.studio` (must be the same mailbox) |
| Sender name | `RPS Cohorts` |
| Host | `smtp.gmail.com` |
| Port | `465` |
| Username | `cohorts@rockpaperscissors.studio` |
| Password | the 16-letter app password |

Then **Authentication → Rate Limits** → raise **Rate limit for sending emails**
(it starts at 30 an hour with custom SMTP; 100 to 200 is reasonable).

Without this step Supabase uses its own test sender, which only sends a few emails
an hour, so signups and password resets stop arriving.

### 2b. Where links in those emails may go
**Authentication → URL Configuration**:

- **Site URL**: `https://cohorts.rockpaperscissors.studio` once live
  (`http://localhost:3100` while testing on a laptop).
- **Redirect URLs**, add both:
  - `http://localhost:3100/**`
  - `https://cohorts.rockpaperscissors.studio/**`

If an address isn't on this list, Supabase silently sends people to the Site URL
instead, and email links and Google sign-in land on the wrong page.

### 2c. Keep email confirmation on
**Authentication → Sign In / Providers → Email**: leave **Confirm email** on.
The site already handles it: after signing up it tells people to check their inbox.

### 2d. Google sign-in (already turned on, please check)
In **Google Cloud Console → APIs & Services → Credentials → the OAuth client**
(client ID `845129895160-rph56amm…`):

- **Authorised redirect URIs** must include
  `https://uqkiunnnlllzlyixaeic.supabase.co/auth/v1/callback`
  (Supabase shows this as the Callback URL on its Google provider page).
- **Authorised JavaScript origins**: `http://localhost:3100` and
  `https://cohorts.rockpaperscissors.studio`.
- **OAuth consent screen → Publishing status** must be **In production**.
  While it says *Testing*, only the listed test users can sign in with Google.
- The client secret was shared in a chat, so please **create a new secret**, paste it
  into Supabase (Authentication → Sign In / Providers → Google), and delete the old one.

---

## 3. The site's settings

Add these to `cohorts-app/.env.local` on a laptop, and to the hosting provider's
environment variables for the live site:

```
GMAIL_USER=cohorts@rockpaperscissors.studio
GMAIL_APP_PASSWORD=xxxx xxxx xxxx xxxx
GMAIL_FROM_NAME=RPS Cohorts
MAIL_REPLY_TO=cohorts@rockpaperscissors.studio
```

Restart the site after changing them. Without these the site still works; it just
doesn't send the workshop emails (each skipped email is logged).

Gmail sends at most about 2,000 emails a day from one Workspace mailbox, which is
plenty for workshop announcements to the current list. If the list grows past that,
switch to Resend (`RESEND_API_KEY`, see `.env.example`); the site prefers Resend
when both are set.

The live site also needs these, already in `.env.local` for testing:

```
NEXT_PUBLIC_SUPABASE_URL=https://uqkiunnnlllzlyixaeic.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_…
SUPABASE_SERVICE_ROLE_KEY=sb_secret_…        (server only, never in the browser)
NEXT_PUBLIC_SITE_URL=https://cohorts.rockpaperscissors.studio
```

---

## 4. Checking it works

- **Supabase emails:** on `/login`, enter your email, choose "I forgot my password", and
  check that the reset email arrives from the Cohorts mailbox and its link logs you in.
- **Site emails:** save a spot in an upcoming workshop; the "Your spot is saved" email
  should arrive within a minute. If it doesn't, the server log says why.
