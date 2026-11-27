import Link from "next/link";
import "./landing.css";
import { CountdownFigure, GuestTry, LandingAir } from "@/components/Landing";

export const dynamic = "force-static";

const TOOLS: [string, string][] = [
  ["create_quote", "Saves a new quote with every dish and service"],
  ["list_quotes", "Finds quotes by client, venue or status"],
  ["get_quote", "Reads the latest version, with your edits"],
  ["update_quote", "Changes guests, date, discount or terms"],
  ["add_items", "Adds dishes or services"],
  ["update_item", "Changes one line"],
  ["remove_item", "Takes one line out"],
];

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 8.5l3.2 3L13 4.5" /></svg>
);

export default function Home() {
  return (
    <div className="ld">
      <LandingAir />

      <header className="ld-nav">
        <div className="container">
          <Link href="/" className="ld-word" aria-label="Daawat home">Daawat<b>.</b></Link>
          <nav className="ld-nav-links" aria-label="Main">
            <a href="#how" className="ld-hide-sm">How it works</a>
            <a href="#tools" className="ld-hide-sm">For Claude</a>
            <Link href="/login" className="ld-btn sm">Log in</Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="ld-hero">
          <div className="container">
            <div>
              <CountdownFigure />
              <h1 className="ld-rise" style={{ ["--d" as string]: 200 }}>For a 300-guest wedding quote.</h1>
              <p className="lead ld-rise" style={{ ["--d" as string]: 320 }}>
                Your Claude plans the menu; Daawat prices it and gets it accepted.
              </p>
              <div className="ld-actions ld-rise" style={{ ["--d" as string]: 440 }}>
                <Link href="/dashboard/connect" className="ld-btn">Connect your Claude</Link>
                <Link href="/dashboard" className="ld-link">Open the dashboard</Link>
              </div>
              <p className="ld-terms ld-rise" style={{ ["--d" as string]: 520 }}>Runs on your own Claude plan. No AI keys inside Daawat.</p>
            </div>

            <figure className="ld-hang" style={{ margin: 0 }}>
              <div className="ld-strips" aria-hidden>
                <div className="ld-strip"><span><i>No. 1</i>Starters</span></div>
                <div className="ld-strip"><span><i>No. 2</i>Main course</span></div>
                <div className="ld-strip"><span><i>No. 3</i>Desserts</span></div>
                <div className="ld-strip"><span><i>No. 4</i>Live counters</span></div>
                <span className="ld-rivet" />
              </div>
              <div className="ld-mat">
                <img src="/landing/proposal.jpg" width={960} height={1200} alt="A Daawat proposal for the Khan family's wedding reception: starters, biryani and desserts priced for 350 guests." />
                <figcaption className="ld-edition"><span className="num">350 guests</span><span>Khan family, Palace Grounds</span></figcaption>
              </div>
            </figure>
          </div>
        </section>

        <section id="how" className="ld-section">
          <div className="container">
            <div className="ld-head">
              <h2>How a quote moves</h2>
              <p>One message in Claude. A priced proposal in Daawat. A yes from the family on WhatsApp.</p>
            </div>
            <div className="ld-rows">
              <div className="ld-row">
                <span className="ld-n num">1</span>
                <div><h3>You ask Claude</h3><p>Describe the event the way you would to your head cook.</p></div>
                <div className="ld-panel">
                  <p className="ld-say">Khan family reception, 20 December, 300 guests, Hyderabadi menu, around ₹900 a plate.</p>
                  <span className="ld-tool"><Check />daawat create_quote</span>
                </div>
              </div>
              <div className="ld-row">
                <span className="ld-n num">2</span>
                <div><h3>Daawat does the maths</h3><p>Change the guest count and every per-plate dish, the GST and the total follow.</p></div>
                <div className="ld-panel"><GuestTry /></div>
              </div>
              <div className="ld-row">
                <span className="ld-n num">3</span>
                <div><h3>The family says yes</h3><p>They open your link on their phone and accept. You see it in seconds.</p></div>
                <div className="ld-panel bare">
                  <div className="ld-card">
                    <strong>Sultan&apos;s Caterers</strong>
                    <p>Wedding reception for the Khan family</p>
                    <span className="ld-accepted"><Check />Accepted by Imran Khan</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="tools" className="ld-section">
          <div className="container ld-split">
            <div>
              <h2>Seven tools your Claude can call</h2>
              <p>Daawat connects over MCP with a private link from your dashboard. Your Claude does the thinking; Daawat keeps the record.</p>
              <Link href="/dashboard/connect" className="ld-btn">Get your connector link</Link>
            </div>
            <table className="ld-table">
              <thead><tr><th scope="col">Tool</th><th scope="col">What it does</th></tr></thead>
              <tbody>
                {TOOLS.map(([name, does]) => (
                  <tr key={name}><td><code>{name}</code></td><td>{does}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="ld-section ld-statement">
          <div className="container">
            <p className="big">Claude plans the menu. Daawat keeps the record.</p>
            <p className="wall ld-dropcap">
              A chat can write a beautiful menu, but it ends there. It cannot send the family a link, re-price
              everything when 300 guests become 350, or tell you who said yes and when. Daawat does all three,
              with no AI of its own: the thinking stays on your Claude plan.
            </p>
          </div>
        </section>

        <section className="ld-section ld-close">
          <div className="container">
            <h2>Your next quote starts with one message.</h2>
            <Link href="/dashboard/connect" className="ld-btn">Connect your Claude</Link>
          </div>
        </section>
      </main>

      <footer className="ld-foot">
        <div className="container">
          <div>
            <p className="ld-letter">Made for Sultan&apos;s Caterers in Bengaluru, and every kitchen that still quotes on paper.</p>
            <p className="ld-sign">Hamzah, November 2026</p>
          </div>
          <nav aria-label="Footer">
            <Link href="/login" className="ld-link">Log in</Link>
            <Link href="/dashboard/connect" className="ld-link">Connect Claude</Link>
            <a href="https://github.com/Hamzyzz-k/daawat" className="ld-link">Source on GitHub</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
