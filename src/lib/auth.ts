import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { jwtVerify, SignJWT } from "jose";
import { getEnv } from "@/lib/env";

const ADMIN_SESSION_COOKIE_NAME = "xeneon-admin-session";
const DISPLAY_SESSION_COOKIE_NAME = "xeneon-display-session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 30;

type SessionRole = "admin" | "display";

type SessionCookieName =
  | typeof ADMIN_SESSION_COOKIE_NAME
  | typeof DISPLAY_SESSION_COOKIE_NAME;

function getSessionSecret() {
  return new TextEncoder().encode(getEnv().SESSION_SECRET);
}

async function createSession(
  cookieName: SessionCookieName,
  role: SessionRole,
  username: string,
) {
  const token = await new SignJWT({ role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(username)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getSessionSecret());

  const cookieStore = await cookies();
  const isProduction = process.env.NODE_ENV === "production";

  cookieStore.set(cookieName, token, {
    httpOnly: true,
    sameSite:
      role === "display" ? (isProduction ? "none" : "lax") : "lax",
    secure: isProduction,
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

async function clearSession(cookieName: SessionCookieName) {
  const cookieStore = await cookies();
  cookieStore.delete(cookieName);
}

async function getSession(cookieName: SessionCookieName, expectedRole: SessionRole) {
  const cookieStore = await cookies();
  const token = cookieStore.get(cookieName)?.value;

  if (!token) {
    return null;
  }

  try {
    const verified = await jwtVerify(token, getSessionSecret());

    if (verified.payload.role !== expectedRole || !verified.payload.sub) {
      return null;
    }

    return {
      username: verified.payload.sub,
    };
  } catch {
    return null;
  }
}

export async function createAdminSession(username: string) {
  await createSession(ADMIN_SESSION_COOKIE_NAME, "admin", username);
}

export async function createDisplaySession(username: string) {
  await createSession(DISPLAY_SESSION_COOKIE_NAME, "display", username);
}

export async function clearAdminSession() {
  await clearSession(ADMIN_SESSION_COOKIE_NAME);
}

export async function clearDisplaySession() {
  await clearSession(DISPLAY_SESSION_COOKIE_NAME);
}

export async function getAdminSession() {
  return getSession(ADMIN_SESSION_COOKIE_NAME, "admin");
}

export async function getDisplaySession() {
  return getSession(DISPLAY_SESSION_COOKIE_NAME, "display");
}

export async function isAdminAuthenticated() {
  return Boolean(await getAdminSession());
}

export async function canAccessDisplay() {
  return Boolean((await getDisplaySession()) ?? (await getAdminSession()));
}

export async function requireAdminPage() {
  const session = await getAdminSession();

  if (!session) {
    redirect("/admin/login");
  }

  return session;
}

export async function requireDisplayPage(nextPath: string) {
  const displaySession = await getDisplaySession();

  if (displaySession) {
    return displaySession;
  }

  const adminSession = await getAdminSession();

  if (adminSession) {
    return adminSession;
  }

  redirect(`/display/login?next=${encodeURIComponent(nextPath)}`);
}
