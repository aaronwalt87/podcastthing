# Signal

A personal technology dashboard: a tech-news feed, a market board for the names
that move it, and a podcast archive with a real player — in one place, cached
server-side and refreshed on a schedule.

Built with **Next.js 14 (App Router)**, TypeScript, Tailwind, Upstash Redis and
Vercel Blob. The design system is documented in [`design.md`](./design.md).

---

## Quick start

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

**No credentials required to run locally.** With no Redis configured and
`NODE_ENV !== 'production'`, the site renders development fixtures
(`src/lib/sample-data.ts`) so the layout is immediately reviewable. Production
never uses them — an unconfigured production deploy shows real empty states.

To run against real data, copy the example env file and fill in what you need:

```bash
cp .env.local.example .env.local
```

| Variable | Required | Purpose |
|---|---|---|
| `UPSTASH_REDIS_REST_URL` | for real data | Cache + episode store |
| `UPSTASH_REDIS_REST_TOKEN` | for real data | — |
| `ADMIN_PASSWORD` | for `/admin` | Shared admin password |
| `CRON_SECRET` | for refresh jobs | Bearer token on the refresh endpoints |
| `BLOB_READ_WRITE_TOKEN` | for uploads | Vercel Blob audio storage |
| `FINNHUB_TOKEN` | optional | Intraday quotes; without it the board uses keyless end-of-day closes |
| `NEWS_TTL_SECONDS` | optional | News cache TTL, default `7200` |

---

## What's in it

### News — `/news`
Sixteen RSS and Atom feeds plus six Hacker News queries, parsed server-side,
deduplicated by content hash, and classified by keyword so a story lands in the
section it belongs to rather than the one its publisher sits in. Searchable and
filterable by category and source.

### Markets — `/markets`
Sixteen tech names and two index proxies with 60-day trend lines, a sortable
board, sector heatmap and breadth readout.

Quotes come from Finnhub when `FINNHUB_TOKEN` is set, and fall back to Stooq
end-of-day closes when it isn't — so the board renders without any key, and each
quote records which source it came from. Sparklines are server-rendered SVG; no
charting library ships to the browser.

### Podcasts — `/podcasts`
Searchable, filterable and sortable archive. The player keeps a per-episode
position in `localStorage`, supports playback rate, ±15/30s skip, a queue, OS
media controls via the Media Session API, and keyboard shortcuts.

### Command palette
`⌘K` / `Ctrl-K`, or `/` outside a text field. Searches episodes, headlines and
tickers through `/api/search`.

### Admin — `/admin`
Password-gated episode CRUD with direct-to-Blob audio upload.

---

## Architecture notes

- **Server components by default.** `'use client'` appears only where a
  component needs interactivity. News rows, sparklines and quote cards render
  on the server.
- **Playback position lives in its own React context** (`ClockContext`)
  separate from transport state, so the clock ticking four times a second
  re-renders the scrubber and nothing else.
- **Redis is lazy and null-safe.** A missing or failing store degrades to an
  empty state, never a 500.
- **All colour comes from CSS custom properties** in `src/app/globals.css`,
  mapped into Tailwind by `tailwind.config.ts`. No component hard-codes a hex.

```
src/
├── app/                    # routes: / /news /markets /podcasts /admin + api
├── components/
│   ├── nav/                # SiteHeader, CommandPalette
│   ├── home/               # Hero, SignalField (canvas)
│   ├── news/               # NewsFeed, NewsDigest, NewsRow
│   ├── markets/            # MarketStrip, MarketTable, SectorHeatmap, Sparkline, QuoteCard, Delta
│   ├── podcasts/           # EpisodeArchive, EpisodeCard, EpisodeArtwork, PlayButton
│   ├── player/             # PlayerBar
│   ├── admin/              # EpisodeForm, EpisodeList, LoginForm
│   └── ui/                 # Reveal, Spotlight, SectionHeader
├── context/PlayerContext.tsx
├── lib/                    # episodes, news, stocks, redis, format, auth, sample-data
└── types/
```

---

## Scheduled refresh

Two cron jobs (see `vercel.json`) hit authenticated refresh endpoints:

```bash
curl https://<your-domain>/api/news/refresh   -H "Authorization: Bearer $CRON_SECRET"
curl https://<your-domain>/api/stocks/refresh -H "Authorization: Bearer $CRON_SECRET"
```

Vercel's Hobby plan allows daily crons only; the schedules in `vercel.json`
reflect that.

---

## Deployment

1. Import the repo on Vercel (Next.js is auto-detected).
2. **Storage → Blob** — connect a store (`BLOB_READ_WRITE_TOKEN` is added
   automatically).
3. **Marketplace → Upstash Redis** — install it (both Redis vars are added
   automatically).
4. Add `ADMIN_PASSWORD`, `CRON_SECRET`, and optionally `FINNHUB_TOKEN` under
   **Settings → Environment Variables**.
5. Redeploy.

---

## Checks

```bash
npm run lint
npm run build
```

There is no test runner configured; lint and a production build are the gate.

### Tech observatory

The Markets route shows watchlist breadth and equal-weight sector means for
tracked stocks, excluding the SPY and QQQ benchmarks. The activity counter
compares prices with the prior refresh only when provider timestamps advance.
It does not measure trade volume.

Compare up to five companies with SPY, QQQ or no benchmark. 1D uses the last
two shared closes. The other windows span 7, 30, 90, 365 or 1826 calendar days
ending on the last common date. All uses the entire available overlap. The
scheduled history fetch requests 1900 days and keeps at most 1300 daily closes.
Older caches expand after the next successful refresh. Provider availability
can shorten any window. The date caption reports the actual overlap.
Changes are price returns without dividends.

Optional server environment variable `MARKET_REFERENCE_JSON` supplies dated
market caps in USD and future confirmed UTC earnings times. Supply only data
cleared for public display. Example schema using a fictional symbol:

```json
{"DEMO":{"cap":1000000000,"asOf":"2026-12-01","earnings":"2027-02-02T21:00:00Z"}}
```

Refresh this manually when values change. Without a complete set of caps for
the visible stocks, row tiles share equal widths. Without future events the
countdown stays hidden. No additional subscription or automated source is enabled.

Finnhub quotes and Stooq daily closes have independent timestamps. Configure
`FINNHUB_TOKEN` for quotes; `STOOQ_API_KEY` optionally supplies a server-only
download key to Stooq. Historical availability depends on upstream access. No
credentials are sent to the browser. An unavailable history feed leaves the
quote board usable and names the missing series.

The v3 cache keeps a last-successful fallback for 90 days, retaining original
quote/history dates through partial outages. The existing refresh schedule is
unchanged. Legacy v2 quotes remain usable, but undated arrays cannot enter a
dated comparison. Development-only fixtures exercise the populated UI;
production never substitutes generated prices.

Run `node scripts/market-history-check.mjs` for parsing, comparison and outage
retention checks, alongside lint, build and the theme check.

## AW–01 public snapshot feed

The homepage and Markets route support optional Finazon US Equities Basic snapshots.
The adapter is off by default. No credentials are needed to develop with the sample dashboard.

1. Confirm the subscription permits anonymous public display on aaronjwalters.com,
   including caching, applicable attribution and the required snapshot rate.
   Check existing provider rights separately. Do not use personal-only keys for public display.
2. Configure Upstash and set server-only `FINAZON_API_KEY` and
   `FINAZON_SNAPSHOT_RPM` to the purchased snapshot requests per minute.
   The default rotates two symbols each minute. A 16-symbol board takes about
   eight minutes per pass at that rate. Set 16 only with capacity for 16 snapshot
   requests per minute. Requests are sent as one parallel batch.
3. Enable `FINAZON_PUBLIC_DISPLAY=true` only after approval. Check the source
   and provider time on /markets during a regular US trading session.
   Removing the flag and redeploying immediately bypasses this feed and its cache.
4. Set `NEXT_PUBLIC_SITE_URL=https://aaronjwalters.com` if overriding the default.

Visible tabs request a server refresh every 61 seconds. A shared 60-second Redis
lock caps upstream calls across visitors. The first visitor after an idle period
triggers the next batch. The weekday regular-hours clock does not account for
exchange holidays or early closes. A quote may be older than its fetch time.
Finazon is a partial-market feed. Daily comparisons still use dated Stooq closes.
The scheduled cache, legacy Finnhub integration and their credentials are independent.

Run `node scripts/quote-feed-check.mjs` and `node scripts/market-history-check.mjs`
to test with mock responses. Never put keys in browser variables or commit them.
