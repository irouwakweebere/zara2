# Skindrug Gist Admin CMS

Standalone private Next.js CMS workspace. It shares the production Supabase project with the public storefront and is intended to deploy separately, for example at `admin.yourdomain.com`.

## Local preview

Create `cms/.env.local` with the settings listed under Required setup. From the repository root, run:

```bash
cd cms
npm ci
npm run dev
```

Open `http://localhost:3006`.

## Required setup

1. Fill `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from the Skindrug Gist Supabase project. The service-role key is server-only: never prefix it with `NEXT_PUBLIC_`, commit it, paste it in chat, or expose it in the browser.
2. Set `CMS_ADMIN_EMAIL` to the admin mailbox, `CMS_ADMIN_PASSWORD` to a unique 12+ character password, and `CMS_SESSION_SECRET` to a random 32+ character secret.
3. For Gmail SMTP, set `SMTP_USER` to the Gmail mailbox that owns the app password and `SMTP_PASS` to a fresh Google app password. Add both only to the CMS host's server environment; never put them in source control, chat, or `NEXT_PUBLIC_*` variables. The CMS uses `smtp.gmail.com` on port `465` by default; optionally set `SMTP_HOST` and `SMTP_PORT` to override these defaults. If SMTP is configured, CMS replies and vendor decision emails use it. Otherwise, they use EmailJS.
4. To use EmailJS instead, enable a private key in EmailJS Account > Security and set `EMAILJS_PRIVATE_KEY` in the CMS host's server environment. Configure the shared EmailJS template `template_xcteawy`: **To Email** `{{to_email}}`, **Subject** `{{subject}}`, **Reply-To** `{{reply_to}}`; include `{{submission_type}}`, `{{name}}`, `{{email}}`, `{{goal}}`, `{{concerns}}`, and `{{message}}` in its body.
5. Add the CMS production hostname to the hosting provider, point the `admin` DNS record to it, and add that exact origin to the EmailJS allowed-domain list if using EmailJS.

The workspace supports live consultation inbox and in-CMS replies, vendor approval/rejection, individual product moderation, and private assessment records with time-limited signed photo links. Vendors are only able to manage products after their application is approved; listings remain unpublished until product approval.

## Vercel deployment

1. Before deploying, apply the migrations in `../supabase/migrations/` to the same Supabase project, in order: the initial schema, then `20261205153912_cms_inbox_and_skin_assessments.sql`. Verify the target project before applying them.
2. Import the repository into Vercel and set **Root Directory** to `zara/cms`.
3. In **Project Settings → Environment Variables**, add these for **Production**:
   - `SUPABASE_URL` — the project URL from Supabase project settings.
   - `SUPABASE_SERVICE_ROLE_KEY` — the server-only service-role/secret key for that same project.
   - `CMS_ADMIN_EMAIL`, `CMS_ADMIN_PASSWORD` (12+ characters), and `CMS_SESSION_SECRET` (32+ random characters).
   - `SMTP_USER` and `SMTP_PASS` for Gmail SMTP replies (recommended; use a newly generated app password). Optionally set `SMTP_HOST` and `SMTP_PORT`.
   - Or `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`, and `EMAILJS_PRIVATE_KEY` for EmailJS replies.
4. Keep `SUPABASE_SERVICE_ROLE_KEY`, `SMTP_PASS`, and `EMAILJS_PRIVATE_KEY` server-only: do not name them `NEXT_PUBLIC_*`. Do not put secret values in Git or chat.
5. Deploy, then sign in and confirm the inbox, vendors, products, and assessments load. A migration-required message means the shared Supabase schema/migrations need to be applied; a setup-required message means the Supabase URL or server key is missing or invalid.

The storefront and CMS are separate Vercel projects. If the CMS login says access is not configured, add `CMS_ADMIN_EMAIL`, `CMS_ADMIN_PASSWORD`, and `CMS_SESSION_SECRET` to the project serving the CMS login (not the storefront project), select **Production**, then redeploy that CMS project. The email and password must match the configured admin account; the password needs at least 12 characters and the session secret at least 32 random characters.

Generate a session secret locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and paste it directly into Vercel's environment-variable form. Never commit or share the generated value.
