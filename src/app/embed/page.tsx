import { PortfolioClientView } from "@/components/portfolio-client-view";
import { requireDisplayPage } from "@/lib/auth";
import { getPortfolioSnapshot } from "@/lib/portfolio";

export const dynamic = "force-dynamic";

export default async function EmbedPage() {
  await requireDisplayPage("/embed");
  const snapshot = await getPortfolioSnapshot();

  return (
    <>
      <style>{`
        html, body {
          overflow: hidden;
        }
      `}</style>
      <main className="embed-scroll h-screen px-3 py-3 sm:px-4">
        <PortfolioClientView
          initialSnapshot={snapshot}
          endpoint="/api/embed"
          refreshEndpoint="/api/embed"
          mode="embed"
        />
      </main>
    </>
  );
}
