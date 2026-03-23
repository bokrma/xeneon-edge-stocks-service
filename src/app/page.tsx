import { PortfolioClientView } from "@/components/portfolio-client-view";
import { requireAdminPage } from "@/lib/auth";
import { getPortfolioSnapshot } from "@/lib/portfolio";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await requireAdminPage();
  const snapshot = await getPortfolioSnapshot();

  return (
    <PortfolioClientView
      initialSnapshot={snapshot}
      endpoint="/api/portfolio"
      mode="dashboard"
    />
  );
}
