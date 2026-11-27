"use client";

import { useEffect, useRef, useState } from "react";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Reads a CSS colour token as linear-ish RGB (0..1) by painting it into a 1px canvas. */
function tokenRgb(el: Element, name: string): [number, number, number] {
  const c = document.createElement("canvas"); c.width = c.height = 1;
  const x = c.getContext("2d")!;
  x.fillStyle = getComputedStyle(el).getPropertyValue(name).trim() || "black";
  x.fillRect(0, 0, 1, 1);
  const d = x.getImageData(0, 0, 1, 1).data;
  return [d[0] / 255, d[1] / 255, d[2] / 255];
}

const FRAG = `
precision mediump float;
uniform vec2 r; uniform float t; uniform vec3 paper, red, gold; uniform vec2 p;
float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.0-2.0*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 q){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a*n(q); q *= 2.03; a *= 0.5; } return s; }
void main(){
  vec2 uv = gl_FragCoord.xy / r; vec2 q = uv * vec2(r.x/r.y, 1.0) * 1.6;
  q.y -= t * 0.035;
  vec2 w = vec2(fbm(q + t*0.02), fbm(q + vec2(5.2, 1.3) - t*0.015));
  float f = fbm(q + 2.2*w);
  float part = smoothstep(0.0, 0.25, distance(uv, p));
  float rv = smoothstep(0.45, 0.95, f) * (0.55 + 0.45*uv.x) * part;
  float gv = smoothstep(0.55, 1.0, fbm(q*1.3 + 3.0*w + 7.0)) * (1.0 - uv.y*0.6) * part;
  vec3 c = paper + red*rv*0.55 + gold*gv*0.28;
  gl_FragColor = vec4(c * (0.85 + 0.15*uv.y), 1.0);
}`;
const VERT = "attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }";

/** The warm air drifting behind the hero. A still paper colour when scripting is off or motion is reduced. */
export function LandingAir() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv || reduced()) return;
    const gl = cv.getContext("webgl", { antialias: false, premultipliedAlpha: false }); if (!gl) return;
    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram()!;
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (k: string) => gl.getUniformLocation(pr, k);
    const host = cv.closest(".ld")!;
    gl.uniform3fv(u("paper"), tokenRgb(host, "--color-paper"));
    gl.uniform3fv(u("red"), tokenRgb(host, "--veil-red"));
    gl.uniform3fv(u("gold"), tokenRgb(host, "--veil-gold"));
    let pointer = [-1, -1], visible = true, raf = 0;
    const size = () => { cv.width = Math.max(1, Math.round(cv.clientWidth / 3)); cv.height = Math.max(1, Math.round(cv.clientHeight / 3)); gl.viewport(0, 0, cv.width, cv.height); };
    size(); window.addEventListener("resize", size);
    const move = (e: PointerEvent) => { const b = cv.getBoundingClientRect(); pointer = [(e.clientX - b.left) / b.width, 1 - (e.clientY - b.top) / b.height]; };
    window.addEventListener("pointermove", move, { passive: true });
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(); }); io.observe(cv);
    const t0 = performance.now(); let last = 0;
    const loop = (now = performance.now()) => {
      cancelAnimationFrame(raf);
      if (!visible || document.hidden) return;
      // the air moves slowly; 24 frames a second is plenty and keeps scrolling smooth
      if (now - last < 41) { raf = requestAnimationFrame(loop); return; }
      last = now;
      gl.uniform2f(u("r"), cv.width, cv.height); gl.uniform1f(u("t"), (performance.now() - t0) / 1000); gl.uniform2f(u("p"), pointer[0], pointer[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      raf = requestAnimationFrame(loop);
    };
    const vis = () => { if (!document.hidden) loop(); };
    document.addEventListener("visibilitychange", vis);
    loop(); cv.classList.add("on");
    return () => { cancelAnimationFrame(raf); io.disconnect(); window.removeEventListener("resize", size); window.removeEventListener("pointermove", move); document.removeEventListener("visibilitychange", vis); };
  }, []);
  return <div className="ld-air" aria-hidden><canvas ref={ref} /></div>;
}

/** The hero figure: counts down from two hours to two minutes once. The markup already holds the final value. */
export function CountdownFigure() {
  const [v, setV] = useState(2);
  useEffect(() => {
    if (reduced()) return;
    const start = performance.now(), from = 120, to = 2, dur = 1600;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / dur), e = 1 - Math.pow(1 - k, 4);
      setV(Math.round(from + (to - from) * e));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <p className="ld-figure num" aria-label="2 minutes">
      <span aria-hidden>{v}</span><small aria-hidden>min</small>
    </p>
  );
}

// The Khan quote from the README: ₹720 a plate of per-plate dishes, ₹33,000 of counters and setup, ₹5,000 off, 5% GST.
const PER_PLATE = 720, FIXED = 33000, DISCOUNT = 5000, GST = 0.05;
const total = (g: number) => Math.round((PER_PLATE * g + FIXED - DISCOUNT) * (1 + GST));
const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

/** A guest stepper the visitor can try: the same maths Daawat runs on every edit. */
export function GuestTry() {
  const [g, setG] = useState(300);
  return (
    <div className="ld-try">
      <div className="ld-step" role="group" aria-label="Guests">
        <button type="button" onClick={() => setG((x) => Math.max(50, x - 50))} disabled={g <= 50} aria-label="50 fewer guests">−</button>
        <output className="num" aria-live="polite">{g} guests</output>
        <button type="button" onClick={() => setG((x) => Math.min(1000, x + 50))} disabled={g >= 1000} aria-label="50 more guests">+</button>
      </div>
      <div className="ld-total num" aria-live="polite">{inr(total(g))}</div>
      <p className="ld-total-note">The Khan wedding menu, with GST. Try 350.</p>
    </div>
  );
}
