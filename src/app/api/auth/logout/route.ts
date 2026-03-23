import { clearAdminSession, clearDisplaySession } from "@/lib/auth";

export async function POST() {
  await clearAdminSession();
  await clearDisplaySession();
  return Response.json({ ok: true });
}
