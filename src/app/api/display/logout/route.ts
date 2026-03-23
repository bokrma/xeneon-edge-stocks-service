import { clearDisplaySession } from "@/lib/auth";

export async function POST() {
  await clearDisplaySession();
  return Response.json({ ok: true });
}
