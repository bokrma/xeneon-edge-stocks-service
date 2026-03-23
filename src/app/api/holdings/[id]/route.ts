import { isAdminAuthenticated } from "@/lib/auth";
import { deleteHolding, updateHolding } from "@/lib/portfolio";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const holding = await updateHolding(id, await request.json());
    return Response.json(holding);
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Unable to update holding." },
      { status: 400 },
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    await deleteHolding(id);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Unable to delete holding." },
      { status: 400 },
    );
  }
}
