# Session Memory - 2026-03-23

## Session Goal
- Prepare the project for safe public publication.
- Remove committed personal portfolio data from the repository.
- Replace tokenized embed access with a stronger display-auth model.
- Harden access control so the portfolio is not public by accident.

## New Work Completed Today
- Removed the committed personal initial-portfolio file from the app code.
- Replaced automatic first-start seeding with an explicit import command:
  - `npm run import:portfolio -- portfolio-imports/my-portfolio.json`
- Added `src/lib/portfolio-import.ts` for import parsing and asset-type inference.
- Added `scripts/import-portfolio.mts` for command-based portfolio loading.
- Added `portfolio-imports/README.md` and a committed template import example.
- Tightened `.gitignore` for public publishing.
- Locked the main dashboard and `/api/portfolio` behind admin auth.
- Added display login and display session auth:
  - `/display/login`
  - `/api/display/login`
  - `/api/display/logout`
- Removed URL-token dependence from `/embed`, `/embed/widgets`, and `/api/embed`.
- Added security headers via `next.config.ts`.
- Updated public docs to match the new private-import and display-login model.
- Verified the display login flow works and the widget still renders inside a real iframe.

## Important Behavioral Decisions
- Personal holdings should never be committed to the public repository.
- Display access should use a read-only login/session instead of a bearer token in the URL.
- The public dashboard should not remain open if portfolio confidentiality matters.
- Iframe-facing changes still must be validated inside a real iframe.
- Privacy mode continues to hide values and quantity while leaving market price visible.

## Public Documentation Added / Updated
- `README.md` rewritten for the new secure/public repo model.
- `docs/CASE_STUDY.md` updated to describe display login and private import flow.
- `docs/assets/` keeps the public screenshots.
- AI memory files updated again for continuity.

## Validation Performed Today
- `docker compose up -d --build`
- `docker compose exec -T app npm run typecheck`
- `docker compose exec -T app npm run lint`
- `docker compose exec -T app npm run test`
- Runtime access checks:
  - `/api/portfolio` unauthorized without admin session
  - `/api/embed` unauthorized without display/admin session
  - `/` redirects to `/admin/login`
- Real iframe verification after display login.

## Artifacts Worth Reusing
- `docs/assets/embed-widget-page-minimal.png`
- `docs/assets/embed-privacy-prices-visible.png`
- `output/playwright/display-login-widget-auth.png`
- `portfolio-imports/examples/template-portfolio.json`

## Current Product State
- Admin console exists and is protected.
- Display login exists and is separate from admin auth.
- Classic embed exists without URL token dependence.
- Widget embed exists without URL token dependence.
- Public repo no longer contains the user's real portfolio holdings.
- Import flow is explicit and private-file based.

## Known Risks / Follow-up Ideas
- Rate limiting is still in-memory and not shared across multiple app instances.
- `EMBED_ALLOWED_FRAME_ANCESTORS` still needs a tight production allowlist value.
- Display iframe auth in production depends on HTTPS because the read-only cookie must work in an embedded context.
- Market providers may still rate-limit during forced refresh behavior.
- Cost basis and profit/loss are still not implemented.

## Best Resume Point For A Later Session
1. Read `docs/ai-memory/PROJECT_MEMORY_EXPORT.md`.
2. Start the stack with `docker compose up -d --build`.
3. If working on display/auth behavior, verify both access control and iframe rendering.
4. If preparing for production, tighten `EMBED_ALLOWED_FRAME_ANCESTORS` and deploy behind HTTPS.
