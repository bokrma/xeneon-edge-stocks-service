import { EmbedWidgetBoard } from "@/components/embed-widget-board";
import { requireDisplayPage } from "@/lib/auth";
import { getPortfolioSnapshot } from "@/lib/portfolio";

export const dynamic = "force-dynamic";

export default async function EmbedWidgetsPage() {
  await requireDisplayPage("/embed/widgets");
  const snapshot = await getPortfolioSnapshot();

  return (
    <>
      <style>{`
        html, body {
          overflow: hidden;
        }
      `}</style>
      <main className="embed-scroll h-screen px-3 py-3 sm:px-4">
        <EmbedWidgetBoard
          initialSnapshot={snapshot}
          endpoint="/api/embed"
          refreshEndpoint="/api/embed"
        />
      </main>
    </>
  );
}
