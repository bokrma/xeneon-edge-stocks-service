import { AdminPanel } from "@/components/admin-panel";
import { requireAdminPage } from "@/lib/auth";
import { getEnv } from "@/lib/env";
import { getPortfolioSnapshot, listHoldings } from "@/lib/portfolio";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await requireAdminPage();
  const [holdings, snapshot] = await Promise.all([listHoldings(), getPortfolioSnapshot()]);
  const env = getEnv();

  return (
    <AdminPanel
      initialHoldings={holdings}
      initialSnapshot={snapshot}
      embedUrl={`${env.APP_URL}/embed`}
      widgetEmbedUrl={`${env.APP_URL}/embed/widgets`}
      displayLoginUrl={`${env.APP_URL}/display/login?next=${encodeURIComponent("/embed/widgets")}`}
      username={session.username}
    />
  );
}
