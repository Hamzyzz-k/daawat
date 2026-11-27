"use client";

import { useEffect, useRef, useState } from "react";

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Adds `.in` to every [data-reveal] element as it scrolls into view. */
export function RevealOnScroll() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>("[data-reveal]:not(.in)");
    if (reduced() || !("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
  return null;
}

/** Animates a number from its previous value to `value`. Text is always a real number, never blank. */
export function CountUp({ value, format = "num", duration = 1200 }: { value: number; format?: "num" | "inr"; duration?: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(0);
  useEffect(() => {
    if (reduced()) { setShown(value); from.current = value; return; }
    const start = performance.now(), a = from.current, b = value;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration), e = 1 - Math.pow(1 - p, 3);
      setShown(Math.round(a + (b - a) * e));
      if (p < 1) raf = requestAnimationFrame(tick); else from.current = b;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <>{format === "inr" ? "₹" + shown.toLocaleString("en-IN") : shown.toLocaleString("en-IN")}</>;
}

const PROMPT = "Wedding reception for the Khan family, 300 guests, Hyderabadi menu, around ₹900 a plate.";
const LINES: [string, string][] = [
  ["Paneer tikka", "₹90 × 300"],
  ["Chicken 65", "₹120 × 300"],
  ["Mutton dum biryani", "₹380 × 300"],
  ["Live chaat counter", "₹18,000"],
  ["Double ka meetha", "₹60 × 300"],
];

/** Looping hero animation: caterer types → Claude calls create_quote → quote appears in Daawat. */
export function HeroDemo() {
  const [phase, setPhase] = useState(0); // 0 typing, 1 tool call, 2 quote lines, 3 hold
  const [typed, setTyped] = useState(0);
  const [lines, setLines] = useState(0);

  useEffect(() => {
    if (reduced()) { setTyped(PROMPT.length); setLines(LINES.length); setPhase(3); return; }
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(() => !cancelled && fn(), ms));
    const run = () => {
      setPhase(0); setTyped(0); setLines(0);
      let t = 400;
      for (let i = 1; i <= PROMPT.length; i++) { at(t, () => setTyped(i)); t += 28; }
      at(t + 300, () => setPhase(1));
      t += 1700;
      at(t, () => setPhase(2));
      for (let i = 1; i <= LINES.length; i++) { at(t + i * 260, () => setLines(i)); }
      at(t + LINES.length * 260 + 200, () => setPhase(3));
      at(t + LINES.length * 260 + 5200, run);
    };
    run();
    return () => { cancelled = true; timers.forEach(clearTimeout); };
  }, []);

  return (
    <div className="demo-card" aria-label="Animated example: Claude creating a Daawat quote">
      <div className="chat">
        <div className="avatar you">You</div>
        <div className="bubble" style={{ flex: 1 }}>
          {PROMPT.slice(0, typed)}
          {phase === 0 && <span className="caret" />}
        </div>
      </div>
      {phase >= 1 && (
        <div className="chat fade-in" style={{ marginTop: 12 }}>
          <div className="avatar ai">C</div>
          <div style={{ flex: 1 }}>
            <span className="tool-chip">
              {phase === 1 ? <span className="spin" /> : <span style={{ color: "var(--ok)" }}>✓</span>}
              daawat · create_quote
            </span>
            {phase >= 2 && (
              <div className="mini-quote fade-in">
                <h4>Khan family · Wedding reception</h4>
                {LINES.slice(0, lines).map(([n, p]) => (
                  <div className="mini-line" key={n}><span>{n}</span><span>{p}</span></div>
                ))}
                {phase === 3 && (
                  <div className="mini-total fade-in"><span>Total incl. GST</span><b><CountUp value={223650} format="inr" duration={900} /></b></div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** Decorative rotating mandala, drawn with gold strokes. */
export function Mandala({ size = 520, style }: { size?: number; style?: React.CSSProperties }) {
  const petals = Array.from({ length: 16 }, (_, i) => i * 22.5);
  return (
    <svg className="mandala" width={size} height={size} viewBox="-100 -100 200 200" style={style} aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth=".6">
        {[96, 80, 62, 30, 14].map((r) => <circle key={r} r={r} />)}
        {petals.map((a) => <path key={a} transform={`rotate(${a})`} d="M0-30 C12-48 12-66 0-80 C-12-66 -12-48 0-30Z" />)}
        {petals.map((a) => <path key={"o" + a} transform={`rotate(${a + 11.25})`} d="M0-62 C8-72 8-84 0-96 C-8-84 -8-72 0-62Z" />)}
        {petals.map((a) => <circle key={"d" + a} transform={`rotate(${a})`} cx="0" cy="-88" r="1.6" fill="currentColor" />)}
      </g>
    </svg>
  );
}
