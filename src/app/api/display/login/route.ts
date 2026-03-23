import { headers } from "next/headers";
import { createDisplaySession } from "@/lib/auth";
import { isDisplayUsername, verifyDisplayPassword } from "@/lib/admin-credentials";
import { rateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validations";

export async function POST(request: Request) {
  const payload = await request.json();
  const parsed = loginSchema.safeParse(payload);

  if (!parsed.success) {
    return Response.json({ error: "Username and password are required." }, { status: 400 });
  }

  const headerStore = await headers();
  const forwardedFor = headerStore.get("x-forwarded-for");
  const clientIp = forwardedFor?.split(",")[0]?.trim() || "local-display";
  const limit = rateLimit(`display:${clientIp}`);

  if (!limit.allowed) {
    return Response.json(
      {
        error: `Too many login attempts. Try again in ${limit.retryAfterSeconds} seconds.`,
      },
      { status: 429 },
    );
  }

  const usernameMatches = isDisplayUsername(parsed.data.username);
  const passwordMatches = await verifyDisplayPassword(parsed.data.password);

  if (!usernameMatches || !passwordMatches) {
    return Response.json({ error: "Invalid credentials." }, { status: 401 });
  }

  await createDisplaySession(parsed.data.username);

  return Response.json({
    ok: true,
    nextPath:
      typeof payload?.nextPath === "string" && payload.nextPath.startsWith("/")
        ? payload.nextPath
        : "/embed/widgets",
  });
}
