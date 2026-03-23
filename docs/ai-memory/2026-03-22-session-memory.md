# Session Memory - 2026-03-22

## User Intent
- Build a tiny Dockerized stock and crypto tracker for a server and Xeneon Edge display.
- Support editable holdings, units, ordering, worth tracking, live prices, and an iframe-friendly view.
- Keep the system user-friendly and workable from the admin UI and the Xeneon embed.

## What Was Implemented
- Fresh full-stack tracker with Next.js, Prisma, PostgreSQL, Docker Compose, and Docker-first startup.
- Initial holdings seed from the provided portfolio.
- Admin login, add/edit/delete holdings, and drag-and-drop display ordering.
- Public token-protected embed route.
- Live market data integration and quote cache.
- Search/filter/sort controls.
- Iframe-safe controls after native select issues were found.
- Manual refresh routes and buttons.
- Persistent `Simple` view and `Hide values` privacy mode.

## Important Session Decisions
- Keep the embed token-based rather than adding full auth to the iframe.
- Prioritize iframe usability over native browser widgets.
- Verify iframe-facing changes in a real iframe, not only on `/embed`.
- Keep privacy mode local to the browser instead of changing database data.
- Keep forced refresh rate-limited.

## Current Known Working Flows
- `docker compose up -d --build`
- admin login
- holdings CRUD
- holdings reorder
- first-install portfolio seed
- dashboard and embed rendering
- iframe filter/sort controls
- iframe simple view
- iframe hide-values mode
- iframe refresh button hitting the embed refresh route

## Current Rough Edges
- The project folder is not a Git repo.
- Equity refresh behavior may still degrade to stale quotes on some forced refresh cycles.
- Displayed timestamps are minute-level, so refresh feedback is not always visually obvious.

## Files Most Likely To Change Next
- [src/components/portfolio-client-view.tsx](C:\Users\karim\Documents\Claude-projects\Xeneon Edge\Stock Tracker\src\components\portfolio-client-view.tsx)
- [src/components/admin-panel.tsx](C:\Users\karim\Documents\Claude-projects\Xeneon Edge\Stock Tracker\src\components\admin-panel.tsx)
- [src/app/api/embed/route.ts](C:\Users\karim\Documents\Claude-projects\Xeneon Edge\Stock Tracker\src\app\api\embed\route.ts)
- [src/lib/portfolio.ts](C:\Users\karim\Documents\Claude-projects\Xeneon Edge\Stock Tracker\src\lib\portfolio.ts)
- [src/lib/market-data.ts](C:\Users\karim\Documents\Claude-projects\Xeneon Edge\Stock Tracker\src\lib\market-data.ts)

## Suggested Resume Starting Point
- Open [docs/ai-memory/PROJECT_MEMORY_EXPORT.md](C:\Users\karim\Documents\Claude-projects\Xeneon Edge\Stock Tracker\docs\ai-memory\PROJECT_MEMORY_EXPORT.md).
- Start the Docker stack.
- Re-run typecheck, lint, and tests.
- Decide whether the next change is:
  - iframe UX refinement
  - refresh reliability investigation
  - additional portfolio analytics
