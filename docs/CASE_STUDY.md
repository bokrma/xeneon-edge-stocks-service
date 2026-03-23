# Case Study

## Overview

Xeneon Edge Stock Tracker is a self-hosted stock and crypto portfolio app built around a display-device use case.

The target setup is:
- a server runs the application and market-data refresh logic
- an admin controls holdings from a protected console
- a Xeneon Edge device signs in with a read-only display account
- the display then loads a clean iframe-based portfolio view

The final design is intentionally split between admin editing and display consumption.

## The Original Problem

Most portfolio apps are personal dashboards, not display systems.

The practical requirements here were different:
- support stocks and crypto in one board
- allow manual display order
- work well in an iframe on the Xeneon Edge
- show live prices and portfolio totals
- allow privacy mode in a shared room
- avoid exposing personal holdings in a public code repository

## What Was Built

### 1. Full-stack app
- Next.js 16 app router
- Prisma ORM
- PostgreSQL persistence
- Docker Compose runtime

### 2. Admin console
- Single-admin login using env-configured credentials
- Add, edit, and delete holdings
- Decimal units support
- Drag-and-drop display order
- Manual quote refresh
- Live preview of the display payload

### 3. Display login model
The display no longer depends on a bearer token in the iframe URL.

Instead:
- the display signs in through `/display/login`
- the app sets a read-only display session cookie
- `/embed` and `/embed/widgets` then work without embedding a secret in the URL

This is a cleaner operational model for a wall display and reduces token leakage risk.

### 4. Two embed layouts
#### Classic embed
- board-style portfolio view
- search, filter, sort, refresh
- simple and detailed views

#### Widget embed
- compact cards for the Xeneon Edge
- burger-menu controls
- auto-fit multi-column grid
- minimal and maximal detail modes
- hidden scrollbar with working scroll

### 5. Privacy-aware presentation
Privacy mode was refined so it hides only position-sensitive data:
- hidden: value, totals, quantity, portfolio 24h change
- visible: market price

That preserves usefulness on a public or semi-public display while reducing exposure of personal portfolio sizing.

### 6. Private import workflow
The user's actual portfolio is no longer committed in the repository.

Instead:
- the repo contains a template import format
- real holdings go into `portfolio-imports/`
- import is run explicitly with:

```bash
npm run import:portfolio -- portfolio-imports/my-portfolio.json
```

This makes the public repository safer to publish.

## Technical Decisions

### Docker-first workflow
The target environment is a server, so build and validation workflows are based on Docker Compose.

### Admin-only dashboard data
The general dashboard and `/api/portfolio` are now admin-protected so the portfolio is not unintentionally public outside the embed flow.

### Display cookie instead of URL token
A query-string token is operationally weak for a display device because it can leak through logs, history, screenshots, or device config. A read-only display login is a better fit.

### Iframe-first validation
Changes affecting the Xeneon display were validated in real iframe containers rather than only by opening the routes directly.

### Public repo hygiene
Personal holdings were removed from committed source files and replaced with a template-based import path.

## Security Improvements

- admin routes protected by signed HTTP-only cookie session
- display routes protected by separate display login/session
- dashboard snapshot made admin-only
- security headers configured in `next.config.ts`
- repo no longer ships with committed personal portfolio holdings

## Market Data Sources

- Stocks: Stooq
- Optional stock fallback: Alpha Vantage
- Crypto: CryptoCompare
- FX conversion to EUR: ECB

## Important Files

- `src/app/admin/page.tsx`
- `src/app/admin/login/page.tsx`
- `src/app/display/login/page.tsx`
- `src/app/embed/page.tsx`
- `src/app/embed/widgets/page.tsx`
- `src/app/api/embed/route.ts`
- `src/components/admin-panel.tsx`
- `src/components/portfolio-client-view.tsx`
- `src/components/embed-widget-board.tsx`
- `src/lib/auth.ts`
- `src/lib/market-data.ts`
- `src/lib/portfolio.ts`
- `src/lib/portfolio-import.ts`
- `scripts/import-portfolio.mts`
- `portfolio-imports/README.md`

## Screenshots

### Minimal widget mode
![Minimal widget mode](assets/embed-widget-page-minimal.png)

### Privacy mode with prices visible
![Privacy mode with prices visible](assets/embed-privacy-prices-visible.png)

## Validation Summary

Used during implementation:
- `docker compose up -d --build`
- `docker compose exec -T app npm run typecheck`
- `docker compose exec -T app npm run lint`
- `docker compose exec -T app npm run test`

UI-specific validation included:
- iframe rendering checks
- scroll behavior checks
- minimal/maximal detail checks
- privacy-mode checks
- widget density checks

## Future Expansion

- cost basis and P/L
- dividend tracking
- exact Xeneon preset layouts
- ultra-dense market wall mode
- stronger external rate-limit integration through reverse proxy or shared store
