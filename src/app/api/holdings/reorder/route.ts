import { isAdminAuthenticated } from "@/lib/auth";
import { reorderHoldings } from "@/lib/portfolio";

export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const payload = (await request.json()) as { ids?: string[] };
    await reorderHoldings(payload.ids);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Unable to reorder holdings." },
      { status: 400 },
    );
  }
}
