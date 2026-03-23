import { isAdminAuthenticated } from "@/lib/auth";
import { createHolding, listHoldings } from "@/lib/portfolio";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const holdings = await listHoldings();
  return Response.json(holdings);
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const holding = await createHolding(await request.json());
    return Response.json(holding, { status: 201 });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Unable to create holding." },
      { status: 400 },
    );
  }
}
