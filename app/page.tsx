import Link from "next/link";
import { CountUp, HeroDemo, Mandala, RevealOnScroll } from "@/components/Motion";

export const dynamic = "force-dynamic";

const DISHES = [
  "Hyderabadi dum biryani", "Paneer tikka", "Chicken 65", "Mirchi ka salan", "Haleem", "Qubani ka meetha",
  "Double ka meetha", "Live chaat counter", "Mutton seekh kebab", "Dal makhani", "Gulab jamun", "Kesar phirni",
];

export default function Home() {
  return (
    <>
      <RevealOnScroll />
      <header className="topbar">
        <div className="wrap">
          <Link href="/" className="logo">Daawat<span>.</span></Link>
          <nav className="nav">
            <a href="#connect" className="btn ghost">Connect Claude</a>
            <Link href="/dashboard" className="btn primary">Open dashboard</Link>
          </nav>
        </div>
      </header>

      <main className="wrap" style={{ position: "relative" }}>
        <div className="blob" style={{ width: 420, height: 420, background: "rgba(184,19,47,.35)", top: 40, right: -120 }} />
        <div className="blob" style={{ width: 360, height: 360, background: "rgba(214,168,76,.18)", top: 380, left: -160, animationDelay: "-6s" }} />
        <Mandala size={640} style={{ top: -120, right: -260 }} />

        <section className="hero">
          <div>
            <p className="eyebrow rise">For caterers</p>
            <h1 className="rise" style={{ ["--d" as string]: 120 }}>
              Quote a 300-guest wedding in <span className="shimmer">two minutes</span>, not two hours<span className="red">.</span>
            </h1>
            <p className="lede rise" style={{ ["--d" as string]: 260 }}>
              Tell your Claude about the event. It plans the menu and pricing and sends it to Daawat.
              Daawat does the maths and GST, lets you tweak it, and gives your client a link to accept it.
            </p>
            <div className="row rise" style={{ marginTop: 28, ["--d" as string]: 400 }}>
              <a href="#connect" className="btn primary lg">Connect to Claude</a>
              <Link href="/dashboard" className="btn gold-btn lg">See quotes →</Link>
            </div>
          </div>
          <div className="demo rise" style={{ ["--d" as string]: 500 }}>
            <HeroDemo />
          </div>
        </section>
      </main>

      <div className="marquee" aria-hidden>
        <div className="marquee-track">
          {[...DISHES, ...DISHES].map((d, i) => <span key={i}>{d}</span>)}
        </div>
      </div>

      <main className="wrap">
        <div className="section-title" data-reveal>
          <p className="eyebrow">How it works</p>
          <h2>From a chat to a <span className="shimmer">signed booking</span></h2>
        </div>
        <section className="grid3">
          {[
            ["01", "Ask Claude", "“Wedding reception for the Khan family, 300 guests, Hyderabadi menu, around ₹900 a plate.”"],
            ["02", "Check it in Daawat", "The quote lands here with every dish, total and GST. Change prices, guests or dishes. Totals update live."],
            ["03", "Client accepts", "Send the link on WhatsApp. The client sees a clean proposal and taps Accept. You see it instantly."],
          ].map(([n, t, d], i) => (
            <div className="card step" key={n} data-reveal style={{ ["--d" as string]: i * 140 }}>
              <div className="step-n">{n}</div>
              <h3>{t}</h3>
              <p className="muted" style={{ margin: 0 }}>{d}</p>
            </div>
          ))}
        </section>

        <section className="stats" data-reveal>
          <div className="stat"><div className="num">₹0</div><div className="lbl">AI bill for Daawat. Your Claude does the thinking</div></div>
          <div className="stat"><div className="num"><CountUp value={7} /></div><div className="lbl">MCP tools Claude can use</div></div>
          <div className="stat"><div className="num"><CountUp value={5} />s</div><div className="lbl">Live sync between Claude, you and your client</div></div>
          <div className="stat"><div className="num"><CountUp value={3} /></div><div className="lbl">Pricing units: per plate, per unit, flat</div></div>
        </section>

        <section id="connect" className="card stack connect" style={{ marginBottom: 72, padding: 28 }} data-reveal>
          <p className="eyebrow" style={{ marginBottom: 0 }}>Two-minute setup</p>
          <h2 style={{ fontSize: "2rem" }}>Connect Daawat to your Claude</h2>
          <ol className="stack" style={{ paddingLeft: 20 }}>
            <li>
              In Claude, open <b>Settings → Connectors</b> and choose <b>Add custom connector</b>.
            </li>
            <li>
              Name it <b className="gold">Daawat</b> and paste your private connector URL. You’ll find it in your dashboard under{" "}
              <b>Connect Claude</b>.
              <div className="row" style={{ marginTop: 10 }}>
                <Link href="/dashboard/connect" className="btn gold-btn">Get my connector URL →</Link>
              </div>
            </li>
            <li>In a new chat, make sure Daawat is switched on in the tools menu, then try:</li>
          </ol>
          <div className="prompt">
            Make a Daawat quote for the Khan family’s wedding reception on 20 December at Palace Grounds, Bengaluru.
            300 guests, Hyderabadi menu with 2 veg and 2 non-veg starters, biryani, 2 desserts and a live chaat counter. Around ₹900 a plate.
          </div>
          <p className="muted small">
            Claude does the menu planning on your own Claude plan. Daawat has no AI inside. It stores, calculates, edits and shares.
          </p>
        </section>
      </main>

      <footer className="footer">
        <div className="wrap row between">
          <span><span className="logo" style={{ fontSize: "1.1rem" }}>Daawat<span>.</span></span> &nbsp;Catering quotes, planned by your Claude.</span>
          <span>Made in Bengaluru</span>
        </div>
      </footer>
    </>
  );
}
