import { requireLogin, mcpConnectorUrl } from "@/lib/auth";
import { appUrl } from "@/lib/quotes";
import TopBar from "@/components/TopBar";
import CopyButton from "@/components/CopyButton";

export const dynamic = "force-dynamic";

export default async function ConnectPage() {
  await requireLogin();
  const url = mcpConnectorUrl(appUrl());
  return (
    <>
      <TopBar />
      <main className="wrap narrow stack" style={{ padding: "32px 20px 60px" }}>
        <div className="rise">
          <p className="eyebrow" style={{ marginBottom: 8 }}>Two-minute setup</p>
          <h1>Connect Daawat to your Claude</h1>
          <p className="muted">This link is private to your business. Anyone who has it can create and edit your quotes, so don’t post it publicly.</p>
        </div>
        <section className="card stack connect rise" style={{ ["--d" as string]: 120, padding: 28 }}>
          <ol className="stack" style={{ paddingLeft: 20, margin: 0 }}>
            <li>In Claude, open <b>Settings → Connectors</b> and choose <b>Add custom connector</b>.</li>
            <li>
              Name it <b className="gold">Daawat</b> and paste this URL:
              <div className="row" style={{ marginTop: 8, flexWrap: "nowrap" }}>
                <div className="codebox" style={{ flex: 1, wordBreak: "break-all" }}>{url}</div>
                <CopyButton text={url} />
              </div>
            </li>
            <li>In a new chat, switch Daawat on in the tools menu, then try:</li>
          </ol>
          <div className="prompt">
            Make a Daawat quote for the Khan family’s wedding reception on 20 December at Palace Grounds, Bengaluru.
            300 guests, Hyderabadi menu with 2 veg and 2 non-veg starters, biryani, 2 desserts and a live chaat counter. Around ₹900 a plate.
          </div>
        </section>
      </main>
    </>
  );
}
