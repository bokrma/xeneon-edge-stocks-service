# Project Memory Export

## Snapshot Metadata
- Export date: `2026-03-23`
- Export timezone: `Europe/Berlin`
- Repository path: `C:\Users\karim\Documents\Claude-projects\Xeneon Edge\Stock Tracker`
- Git status at export time: this workspace had not yet been initialized as a Git repository
- Docker status at export time: app and database validated through `docker compose`
- Latest dated note: `docs/ai-memory/2026-03-23-session-memory.md`
- Public showcase doc: `docs/CASE_STUDY.md`

## Project Identity
- Project: Xeneon Edge Stock Tracker
- Purpose: self-hosted stock and crypto tracker for a Xeneon Edge display
- Main user outcomes:
  - manage holdings and exact units
  - support stocks and crypto in one portfolio
  - control the order shown on the display
  - show live prices and portfolio totals in EUR
  - provide a read-only display login for iframe usage
  - keep personal holdings out of the public repository

## Current Objectives
- Keep the app stable and resumable in future sessions
- Preserve iframe usability as a hard requirement for UI changes
- Keep the widget embed as the main Xeneon-specific display mode
- Keep privacy mode limited to hiding position-sensitive values while leaving market prices visible
- Maintain the new secure/public repo model: private import files, admin-only dashboard, display login for embeds

## Architecture And Key Paths
- App shell and routes:
  - `src/app/page.tsx`
  - `src/app/admin/page.tsx`
  - `src/app/admin/login/page.tsx`
  - `src/app/display/login/page.tsx`
  - `src/app/embed/page.tsx`
  - `src/app/embed/widgets/page.tsx`
- Shared UI:
  - `src/components/portfolio-client-view.tsx`
  - `src/components/embed-widget-board.tsx`
  - `src/components/admin-panel.tsx`
  - `src/components/login-form.tsx`
- Auth and env:
  - `src/lib/auth.ts`
  - `src/lib/admin-credentials.ts`
  - `src/lib/env.ts`
- Portfolio and market logic:
  - `src/lib/portfolio.ts`
  - `src/lib/market-data.ts`
  - `src/lib/portfolio-view.ts`
  - `src/lib/portfolio-import.ts`
  - `src/hooks/use-ui-preferences.ts`
- API routes:
  - `src/app/api/auth/login/route.ts`
  - `src/app/api/auth/logout/route.ts`
  - `src/app/api/display/login/route.ts`
  - `src/app/api/display/logout/route.ts`
  - `src/app/api/portfolio/route.ts`
  - `src/app/api/portfolio/refresh/route.ts`
  - `src/app/api/embed/route.ts`
  - `src/app/api/holdings/route.ts`
  - `src/app/api/holdings/[id]/route.ts`
  - `src/app/api/holdings/reorder/route.ts`
- Data and import flow:
  - `prisma/schema.prisma`
  - `scripts/import-portfolio.mts`
  - `portfolio-imports/README.md`
  - `portfolio-imports/examples/template-portfolio.json`
- Ops and docs:
  - `Dockerfile`
  - `docker-compose.yml`
  - `next.config.ts`
  - `.env.example`
  - `README.md`
  - `docs/CASE_STUDY.md`
  - `docs/assets/`

## Setup, Run, And Test Commands
- Start app and database:
  - `docker compose up -d --build`
- Stop app and database:
  - `docker compose down`
- Remove database volume too:
  - `docker compose down -v`
- Hash a new password:
  - `node scripts/hash-password.mjs "your-password"`
- Import a private portfolio file into an empty database:
  - `npm run import:portfolio -- portfolio-imports/my-portfolio.json`
- Container-first checks:
  - `docker compose exec -T app npm run typecheck`
  - `docker compose exec -T app npm run lint`
  - `docker compose exec -T app npm run test`
  - `docker compose exec -T app npm run build`
- Smoke checks:
  - `curl http://localhost:3000/api/health`
  - `curl http://localhost:3000/api/portfolio`
  - `curl http://localhost:3000/api/embed`

## Environment Variables (Names Only, No Values)
- `DATABASE_URL`
- `APP_URL`
- `ADMIN_USERNAME`
- `ADMIN_PASSWORD_HASH`
- `DISPLAY_USERNAME`
- `DISPLAY_PASSWORD_HASH`
- `SESSION_SECRET`
- `EMBED_ALLOWED_FRAME_ANCESTORS`
- `ALPHA_VANTAGE_API_KEY`
- `MARKET_DATA_MODE`
- `POLLING_INTERVAL_MS`
- `FX_BASE_CURRENCY`

## Decisions And Rationale
- The project is Docker-first and should be run and validated through `docker compose`.
- Portfolio totals are normalized to EUR.
- Personal holdings are no longer committed; import is command-based from a private folder.
- The main dashboard and `/api/portfolio` are admin-only to avoid accidental public exposure.
- Embed access now uses a read-only display login/session instead of a query-string bearer token.
- The project still has two embed modes:
  - classic embed for a broader portfolio board
  - widget embed for Xeneon-specific compact presentation
- Iframe-facing UI must be verified in a real iframe container.
- Widget controls are hidden behind a burger button by default.
- Widget board supports `Minimal` and `Maximal` detail modes.
- Privacy mode is display-only, persisted in browser local storage, and hides only position-sensitive data.
- Security headers are configured in `next.config.ts`, but `EMBED_ALLOWED_FRAME_ANCESTORS` still needs a tight production value.

## Work Completed In This Session
- Removed the committed personal portfolio seed from source control.
- Added a private import workflow and template import example.
- Tightened `.gitignore` for public publication.
- Added display login and display logout routes and auth flow.
- Converted embed access from URL token auth to cookie-backed display/admin auth.
- Locked `/` and `/api/portfolio` behind admin auth.
- Added security headers and disabled `X-Powered-By`.
- Updated public docs and screenshots to match the new security/public repo model.
- Verified the display login flow and widget embed inside a real iframe.

## Pending Work / Next Actions
- Initialize Git in this workspace and create the first public commits.
- Push `main` to the configured GitHub remote.
- Tighten `EMBED_ALLOWED_FRAME_ANCESTORS` for the real production display host.
- Consider a shared or reverse-proxy-backed rate limiter for production.
- Consider a third ultra-dense ticker-wall mode.

## Risks / Unknowns
- Rate limiting is still process-local and not shared across instances.
- Display iframe auth in production depends on HTTPS because embedded read-only cookies need the correct browser policy.
- `EMBED_ALLOWED_FRAME_ANCESTORS` is currently environment-driven and must be set carefully in production.
- Market providers may still rate-limit forced refresh behavior.
- Browser-local preferences mean privacy/detail modes remain per device and browser, not server-global.

## Resume Checklist
- Read `docs/ai-memory/2026-03-23-session-memory.md`.
- Read `docs/ai-memory/PROJECT_MEMORY_EXPORT.md`.
- Confirm `.env` is configured locally without copying secrets into docs.
- Start with `docker compose up -d --build`.
- Run:
  - `docker compose exec -T app npm run typecheck`
  - `docker compose exec -T app npm run lint`
  - `docker compose exec -T app npm run test`
- If changing display/auth behavior, verify both:
  - unauthenticated access is blocked
  - the embed still renders after a display login
- If preparing for production, set a strict `EMBED_ALLOWED_FRAME_ANCESTORS` value and deploy behind HTTPS.

## First Prompt For New Session
Read `docs/ai-memory/PROJECT_MEMORY_EXPORT.md` first.

Then:
- restate the current goals
- restate the main risks and unknowns
- list the immediate next 3 actions
- continue execution from the exported state without re-discovering the codebase from scratch
