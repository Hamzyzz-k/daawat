import TopBar from "@/components/TopBar";

/** Shown the moment a quote is clicked, while the server fetches it. */
export default function LoadingQuote() {
  return (
    <>
      <TopBar />
      <main className="wrap" style={{ padding: "24px 20px 60px" }} aria-busy="true" aria-label="Opening quote">
        <div className="skeleton" style={{ width: 90, height: 14 }} />
        <div className="skeleton" style={{ width: "min(520px, 80%)", height: 40, marginTop: 14 }} />
        <div className="editor-layout" style={{ marginTop: 28 }}>
          <div className="stack">
            <div className="card skeleton-card" style={{ height: 210 }} />
            <div className="card skeleton-card" style={{ height: 360 }} />
          </div>
          <div className="stack">
            <div className="card skeleton-card" style={{ height: 260 }} />
            <div className="card skeleton-card" style={{ height: 150 }} />
          </div>
        </div>
      </main>
    </>
  );
}
