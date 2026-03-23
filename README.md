# Xeneon Edge Stock Tracker

A Dockerized stock and crypto portfolio tracker built for a Xeneon Edge wall display.

This app is designed around a real self-hosted display workflow:
- an admin manages holdings on the server
- a read-only display login is used on the wall device
- the Xeneon Edge loads clean iframe pages without a bearer token in the URL

![Widget embed minimal mode](docs/assets/embed-widget-page-minimal.png)

## Highlights

- Single-admin portfolio management
- Separate read-only display login for iframe use
- Stocks and crypto in one portfolio
- Manual drag-and-drop display ordering
- Live prices, EUR portfolio totals, and refresh controls
- Classic embed and widget embed layouts
- Minimal and maximal widget density modes
- Privacy mode that hides values and quantity, but keeps market price visible
- Command-based private portfolio import flow for first-time setup

## Architecture

- Next.js 16
- React 19
- Prisma
- PostgreSQL
- Docker Compose
- Tailwind CSS 4

## Market Data

- Equities: Stooq
- Equities fallback: Alpha Vantage
- Crypto: CryptoCompare
- FX to EUR: ECB

## Main Routes

- `/admin/login` admin login
- `/admin` admin console
- `/display/login` read-only display login
- `/embed` classic iframe embed
- `/embed/widgets` compact widget iframe embed
- `/api/portfolio` admin-only portfolio snapshot
- `/api/portfolio/refresh` admin-only force refresh
- `/api/embed` display/admin-authenticated embed data and refresh route

## Security Model

### Admin access
- Admin login is backed by env-configured username and password hash
- Admin sessions use signed HTTP-only cookies
- Holdings CRUD and admin refresh routes require admin auth

### Display access
- The embed no longer relies on a token in the URL
- Xeneon Edge should sign in once through `/display/login`
- Display access uses a separate read-only session cookie
- In production, the display cookie is configured for third-party iframe use under HTTPS

### Privacy mode
Privacy mode hides:
- position value
- portfolio totals
- quantity / units
- portfolio 24h change

Privacy mode does not hide:
- live market price

## Screenshots

### Widget embed minimal mode
![Widget embed](docs/assets/embed-widget-page-minimal.png)

### Privacy mode with price still visible
![Privacy mode keeps price visible](docs/assets/embed-privacy-prices-visible.png)

## First Run With Docker

Copy the environment template first:

```bash
cp .env.example .env
```

Generate password hashes:

```bash
node scripts/hash-password.mjs "your-admin-password"
node scripts/hash-password.mjs "your-display-password"
```

Start the stack:

```bash
docker compose up -d --build
```

Useful URLs:
- Admin login: `http://localhost:3000/admin/login`
- Display login: `http://localhost:3000/display/login`
- Health: `http://localhost:3000/api/health`

Stop the stack:

```bash
docker compose down
```

Remove the database volume too:

```bash
docker compose down -v
```

## Private Portfolio Import

This public repository does not commit your personal holdings.

Place a private import file inside `portfolio-imports/` and run:

```bash
npm run import:portfolio -- portfolio-imports/my-portfolio.json
```

Committed example file:
- `portfolio-imports/examples/template-portfolio.json`

Committed instructions:
- `portfolio-imports/README.md`

Import behavior:
- intended for empty-database setup
- preserves file order as display order
- supports explicit `assetType`
- infers crypto/equity for many common symbols when `assetType` is omitted

## Environment Variables

Defined in `.env.example`:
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

## Production Notes

Before exposing the app publicly:
- use HTTPS
- set strong random password hashes
- configure `EMBED_ALLOWED_FRAME_ANCESTORS` to the exact display host/origin instead of a broad value
- keep `.env` out of Git
- import your real holdings from the private `portfolio-imports/` folder instead of committing them
- consider reverse-proxy rate limiting in front of the app

## Validation

Docker-first checks used during implementation:

```bash
docker compose up -d --build
docker compose exec -T app npm run typecheck
docker compose exec -T app npm run lint
docker compose exec -T app npm run test
```

Iframe-facing UI and privacy behavior were also verified inside real iframe containers with browser automation.

## Public Showcase Docs

- [Case Study](docs/CASE_STUDY.md)
- [Project Memory Export](docs/ai-memory/PROJECT_MEMORY_EXPORT.md)
- [Continuity Boot Prompt](docs/ai-memory/CONTINUITY_BOOT_PROMPT.md)
- [Latest Session](docs/ai-memory/LATEST_SESSION.md)

## Roadmap Ideas

- cost basis and profit/loss tracking
- dividend tracking
- denser ticker-wall display mode
- exact Xeneon resolution presets
- URL-saved display presets for unattended startup
