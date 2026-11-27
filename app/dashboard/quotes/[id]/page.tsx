import { notFound } from "next/navigation";
import { requireLogin } from "@/lib/auth";
import { getEvents, getQuote, links } from "@/lib/quotes";
import TopBar from "@/components/TopBar";
import QuoteEditor from "@/components/QuoteEditor";

export const dynamic = "force-dynamic";

export default async function EditQuotePage({ params }: { params: Promise<{ id: string }> }) {
  await requireLogin();
  const { id } = await params;
  const quote = await getQuote(id);
  if (!quote) notFound();
  return (
    <>
      <TopBar />
      <main className="wrap" style={{ padding: "24px 20px 60px" }}>
        <QuoteEditor initialQuote={quote} initialEvents={await getEvents(id)} clientUrl={links(id).client_url} />
      </main>
    </>
  );
}
