import { canAccessDisplay } from "@/lib/auth";
import { getPortfolioSnapshot } from "@/lib/portfolio";
import { rateLimit } from "@/lib/rate-limit";

const REFRESH_WINDOW_MS = 30_000;
const REFRESH_RATE_LIMIT_KEY = "display-portfolio-refresh";

export async function GET() {
  if (!(await canAccessDisplay())) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const snapshot = await getPortfolioSnapshot();
  return Response.json(snapshot);
}

export async function POST() {
  if (!(await canAccessDisplay())) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const limit = rateLimit(REFRESH_RATE_LIMIT_KEY, 1, REFRESH_WINDOW_MS);

  if (!limit.allowed) {
    return Response.json(
      {
        error: `Refresh is cooling down. Try again in ${limit.retryAfterSeconds} seconds.`,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSeconds),
        },
      },
    );
  }

  const snapshot = await getPortfolioSnapshot({ forceRefresh: true });
  return Response.json(snapshot);
}
