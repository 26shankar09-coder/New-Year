# Deployment Guide — Midnight 2027 Time Capsule

This application is architected for **Vercel** (Next.js App Router + API routes) and **Supabase** (PostgreSQL + Row Level Security).

## 1. Set Up Supabase (PostgreSQL)

1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase project dashboard.
3. Paste and run the migration file [`supabase/migrations/001_init.sql`](supabase/migrations/001_init.sql).
   - Creates `collections`, `messages`, and `rate_limits` tables with indexes and deduplication constraints.
   - Enables Row Level Security (RLS) so `anon` / client-side queries cannot read `owner_token_hash` or locked messages directly.
4. Go to **Project Settings → API** and copy:
   - **Project URL** (`NEXT_PUBLIC_SUPABASE_URL`)
   - **service_role secret key** (`SUPABASE_SERVICE_ROLE_KEY`) — *keep this server-side only, never expose it as `NEXT_PUBLIC_*`*.

## 2. Deploy to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket (or deploy directly with Vercel CLI: `npx vercel`).
2. Import the project in [vercel.com](https://vercel.com).
3. Add the following **Environment Variables** in Vercel Project Settings:
   - `SUPABASE_URL` = your Supabase Project URL (e.g. `https://<ref>.supabase.co`)
   - `SUPABASE_SERVICE_ROLE_KEY` = your Supabase `service_role` key
   - `NEXT_PUBLIC_APP_URL` = your production URL (e.g. `https://midnight2027.com`)
   - `TOKEN_PEPPER` = a strong random 32+ character string (e.g. generated via `openssl rand -hex 32`)
4. Deploy! Vercel will run `next build` and host all pages and API routes in `bom1` (Mumbai, India, close to IST users — configurable in `vercel.json`).

## 3. Connect a Custom Domain on Vercel

1. Open your Vercel project → **Settings → Domains**.
2. Enter your custom domain (e.g., `midnight2027.com` or `capsule.yourdomain.com`) and click **Add**.
3. Configure the DNS records shown by Vercel at your domain registrar:
   - **Apex domain (`yourdomain.com`)**: Add an `A` record pointing to `76.76.21.21` (or the exact IP displayed in Vercel).
   - **Subdomain (`www.yourdomain.com` or `capsule.yourdomain.com`)**: Add a `CNAME` record pointing to `cname.vercel-dns.com`.
4. Wait for DNS propagation (usually 5–30 minutes); Vercel automatically provisions and renews the SSL/TLS certificate.
5. Update `NEXT_PUBLIC_APP_URL` in Vercel to your custom domain (`https://yourdomain.com`) and redeploy.
