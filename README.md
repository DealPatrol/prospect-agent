# Prospect Agent

An AI SDR workspace: describe an offer, import prospects, enrich them from public company websites, and copy the messages yourself. LinkedIn is never logged into and never automated. Gig Bids drafts Upwork, Thumbtack, and Angi proposals the same way: you copy the proposal and submit it yourself. The app does not log in to those marketplaces or send bids.

Rename the product in `src/config/brand.ts`.

## Scripts

```bash
npm run dev
npm run lint
npm run test
npm run build
```

## Environment

Copy `.env.example` to `.env.local`.

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | No | Neon Postgres pooled connection string. Without it, the workspace stays in this browser. |
| `DATABASE_URL_UNPOOLED` | No | Direct Neon connection string for `npm run db:migrate`. |
| `AI_GATEWAY_API_KEY` | No | Vercel AI Gateway key. Without it, and without `VERCEL_OIDC_TOKEN` on Vercel, drafts are templates and the screen says so. |
| `AI_GATEWAY_MODEL` | No | Gateway model id. Defaults to `openai/gpt-5.4-mini`. |
| `NEXT_PUBLIC_SITE_URL` | No | Absolute site URL for metadata, the sitemap, and robots. |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | No | Contact address on the privacy page. |

The first request that needs the database creates tables if they are missing. Accounts are email and password. Pricing on the marketing site is display only and does not charge a card.

## Routes

- `/` landing page
- `/privacy`, `/terms`
- `/login`, `/signup`
- `/workspace` desk
- `/workspace/icp` ideal customer
- `/workspace/prospects` import and list
- `/workspace/prospects/[id]` messages, copy, and reply helper
- `/workspace/pipeline` stages
- `/workspace/settings` booking link
- `/gig-bids` Gig Bids landing page
- `/workspace/gig-bids` voice profile, pasted jobs, optional public feed, proposal drafts
- `/sitemap.xml`, `/robots.txt`, and the Open Graph image
