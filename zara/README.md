# Skindrug Gist

Skindrug Gist is a skincare guidance and marketplace website built for the brand. The public experience introduces the service, offers consultation and skin-assessment flows, and lists products and approved vendor shops. It also includes a vendor application/inventory portal and a password-protected staff workspace.

## What is in the repo

- **Brand website (`/`)** — editable homepage copy, services, editorial/education section, product highlights, consultation calls to action, and links to marketplace and vendor features.
- **Consultation request (`/api/consultations`)** — validates and stores requests, then the browser EmailJS SDK emails the team.
- **Skin assessment (`/assessment`, `/api/skin-assessment`)** — a nine-part intake form with optional photos. On a self-hosted Node server, submissions and uploaded photos are written to a private local `data/` directory; assessment answers are emailed through EmailJS (uploaded photos are not attached).
- **Marketplace (`/shops`, `/shops/[slug]`)** — public vendor store and product pages.
- **Vendor portal (`/vendors/*`)** — application, email-confirmed sign-in, profile/dashboard, and inventory management. Vendor changes to products are held for staff approval.
- **Admin workspace (`/admin`)** — password-protected homepage editor and vendor/product review tools. Its consultation dashboard currently shows sample preview records; it is not wired to a live consultation inbox.
- **Supabase schema (`supabase-schema.sql`)** — homepage content and marketplace tables, grants, RLS policies, and product-moderation triggers.

Payments are intentionally not implemented: the README and code describe checkout as disabled until Paystack split payments and vendor settlement/commission rules are agreed. Prescription-only products are out of scope for this initial marketplace.

## Requirements and local development

Use **Node.js 22 or newer** (the Supabase client dependency requires it). `.nvmrc` is set to 22.

Create `.env.local` locally and add the settings described under Configuration. Keep it private; do not commit it.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Useful checks:

```bash
npm run lint
npm run build
```

## Configuration

### Form email delivery (EmailJS)

The main website sends consultation and assessment notifications from server routes using the EmailJS Node SDK. Configure `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`, and the server-only `EMAILJS_PRIVATE_KEY` in `.env.local` and in the public-site deployment. In EmailJS Account > Security, enable a private key. Configure the shared template with **To Email** `{{to_email}}`, **Subject** `{{subject}}`, **Reply-To** `{{reply_to}}`, and body variables `{{submission_type}}`, `{{name}}`, `{{email}}`, `{{goal}}`, `{{concerns}}`, and `{{message}}`. The public website always supplies the team inbox as its recipient server-side. Keep the EmailJS private key out of browser code and source control.

### Separate admin CMS

A standalone CMS app is in `cms/` and previews on port 3006. It connects to the same Supabase project and provides the live consultation inbox with in-CMS email replies, vendor application decisions, product-by-product moderation, and private assessment records with expiring photo links. Follow `cms/README.md` to configure its server-only Supabase service-role key, owner login, and EmailJS private key, then deploy it separately at the desired admin subdomain. Keep the CMS server secrets private.

### Admin workspace and homepage editor

Set `ADMIN_PASSWORD` to a unique password of at least 12 characters and `ADMIN_SESSION_SECRET` to a random secret of at least 32 characters. Generate the session secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Homepage content persists through Supabase. Create a Supabase project, run `supabase-schema.sql` in its SQL editor, and set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Never expose the service-role key to the browser. The `/admin` session expires after eight hours.

### Vendor marketplace

Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for browser authentication, plus `SUPABASE_URL` and the server-only `SUPABASE_SERVICE_ROLE_KEY` for staff actions. Set these in `.env.local` for development and in the deployment host's server environment. Never commit `.env.local` or expose the service-role key in a `NEXT_PUBLIC_*` variable.

The initial schema is available as a Supabase CLI migration in `supabase/migrations/20261120134511_initial_skindrug_gist_schema.sql` and as a SQL Editor copy in `supabase-schema.sql`. For a **new or verified non-production project**, authenticate and link the CLI, then apply it:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npm run db:status
npm run db:push
```

The Supabase database password may be requested by the CLI; enter it only in the local terminal, never in chat or a checked-in file. In Supabase Auth, enable email confirmation and allow the callback URL `https://YOUR-DOMAIN/vendors/auth/callback` (plus `http://localhost:3000/vendors/auth/callback` for local development). The local Supabase config also enables confirmation and permits localhost redirects. Configure a working SMTP/email provider for hosted Auth confirmation emails. The schema has not been applied to production; test it in a non-production project and review the policies before applying it to production.

## Important deployment and privacy note

Consultation requests, assessment answers, and skin photos are now stored in the connected Supabase project; assessment images use a private Storage bucket and are shared with the CMS through short-lived signed URLs. The standalone CMS needs the server-only `SUPABASE_SERVICE_ROLE_KEY`; without it, form submissions and admin views remain unavailable. Skin assessments can contain sensitive health information: maintain strict admin access, secure backups, and clear retention/deletion procedures. The API limits photo uploads to three JPEG, PNG, or WebP files of up to 5 MB each and validates image signatures. Email notifications/replies require the EmailJS server private key. The legacy `/admin` route still contains preview/sample consultation records; use the separate `cms/` application for the live inbox.

## Deployment

Deploy as a Node.js 22+ Next.js application. Set the environment variables above in the host, apply and test the Supabase schema, configure EmailJS's connected sender and allowed origins, and verify both intake flows and vendor email confirmation. Do not enable checkout until payment splits and settlement rules are implemented and tested.
