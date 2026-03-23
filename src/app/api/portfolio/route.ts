import { isAdminAuthenticated } from "@/lib/auth";
import { getPortfolioSnapshot } from "@/lib/portfolio";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const snapshot = await getPortfolioSnapshot();
  return Response.json(snapshot);
}
