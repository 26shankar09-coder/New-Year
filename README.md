# Midnight 2027 — A New Year Message Time Capsule

A full-stack digital message time capsule built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, and **Supabase (PostgreSQL)** with a built-in **Node SQLite** local database adapter for zero-config local development and testing.

## Features

- **Instant Capsule Creation**: Create your own time capsule with just your name—no account needed. Generates a unique, non-guessable public link (`/a/<slug>`) and a separate HMAC-SHA256-protected private owner link (`/manage/<token>`).
- **Friend / Contributor Experience**: Clean message editor with optional title, anonymous toggle, live 5,000-word counter, duplicate-submission prevention, honeypot spam protection, and DB-backed rate limiting.
- **True Server-Side Midnight Sealing**: All collections share one synchronized global unlock timestamp: **January 1, 2027 · 00:00:00 Asia/Kolkata (IST)** (`2026-12-31T18:30:00.000Z`). Before midnight, zero message contents are queried or returned via SSR HTML, public APIs, or owner APIs.
- **Midnight Unlock Experience**: Envelope reveal animation, subtle confetti & fireworks celebration, individual letter reader with previous/next navigation, "Read All Together" view, individual copy, and **PDF keepsake export**.
- **Private Owner Management**: View sealed letter count, share invite links (Copy, WhatsApp, Native Share), inspect lock status, read unlocked letters after midnight, or permanently delete the collection.

## Local Development & Testing

```bash
npm install
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000). Without Supabase credentials, the app automatically uses a real local SQLite database at `./data/timecapsule.db`.

### Run Automated End-to-End Tests

```bash
npm run build
npm run test:api
```

## Production Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for Supabase PostgreSQL migration (`supabase/migrations/001_init.sql`), Vercel deployment, and custom domain setup.
