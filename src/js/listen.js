// Three recordings per plugin. The dry recording runs alongside, so the switch changes only the plugin.
import { ROOT } from "./shop.js";
export function listen(root, onTake = () => {}) {
  const takes = JSON.parse(root.querySelector("script").textContent), $ = s => root.querySelector(s), cv = $("canvas"), play = $(".play"), dryBtns = [...root.querySelectorAll("[data-dry]")], tabs = [...root.querySelectorAll("[data-take]")];
  const kept = new Map(); let ctx, sel = 0, dry = false, live = null, at = 0, t0 = 0, raf = 0, want = false;
  const load = src => { if (!kept.has(src)) { const e = {}; e.ready = fetch(ROOT + "audio/" + src).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => (ctx ||= new (window.AudioContext || webkitAudioContext)()).decodeAudioData(b)).then(b => { e.buf = b; e.peaks = peaks(b); return e; }).catch(x => { kept.delete(src); throw x; }); kept.set(src, e); } return kept.get(src).ready; };
  const peaks = b => { const n = 400, c = b.getChannelData(0), s = Math.floor(b.length / n); return Float32Array.from({ length: n }, (_, i) => { let m = 0; for (let j = i * s; j < (i + 1) * s; j += 5) m = Math.max(m, Math.abs(c[j])); return m; }); };
  const wet = () => kept.get(takes[sel].src), dur = () => wet()?.buf?.duration || 0, pos = () => live ? Math.min(dur(), at + Math.max(0, ctx.currentTime - t0)) : at;
  const time = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  function draw() {
    const d = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; if (!w) return; cv.width = w * d; cv.height = h * d; const g = cv.getContext("2d"); g.scale(d, d);
    const e = dry ? kept.get(takes[sel].dry) : wet(), p = e?.peaks, x1 = dur() ? pos() / dur() * w : 0, step = 4, n = Math.floor(w / step), len = p && dur() ? e.buf.duration / dur() : 1;
    for (let i = 0; i < n; i++) { const k = Math.floor(i / n * 400 / len), v = p ? (k < 400 ? p[k] : 0) : 0, a = Math.max(1, Math.pow(v, .75) * (h / 2 - 4)); g.fillStyle = i * step < x1 ? (dry ? "#fff" : "#00eed4") : "#6a6a6a"; g.fillRect(i * step, h / 2 - a, 2, a * 2); }
    $(".time").textContent = dur() ? `${time(pos())} / ${time(dur())}` : ""; cv.setAttribute("aria-valuemax", Math.round(dur())); cv.setAttribute("aria-valuenow", Math.round(pos())); cv.setAttribute("aria-valuetext", time(pos()));
  }
  function halt() { if (!live) return; at = pos(); const o = live; live = null; o.out.gain.setTargetAtTime(0, ctx.currentTime, .012); setTimeout(() => { o.src.forEach(s => { try { s.stop(); } catch {} }); o.out.disconnect(); }, 90); label(); }
  function label() { play.classList.toggle("on", !!live); play.setAttribute("aria-label", live ? "Pause" : "Play"); }
  function tick() { draw(); if (live && pos() >= dur() - .02) { halt(); at = 0; want = false; draw(); } if (live) raf = requestAnimationFrame(tick); }
  async function start() {
    want = true; const k = sel, t = takes[k]; $(".bad").hidden = true; ctx ||= new (window.AudioContext || webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume();
    try { await Promise.all([load(t.src), load(t.dry)]); } catch { want = false; $(".bad").hidden = false; return; }
    if (!want || k !== sel || live) return; if (at >= dur() - .05) at = 0;
    const out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination); t0 = ctx.currentTime + .05; out.gain.setTargetAtTime(1, t0, .01);
    const one = (e, on) => { const s = ctx.createBufferSource(), v = ctx.createGain(); s.buffer = e.buf; v.gain.value = on ? 1 : 0; s.connect(v).connect(out); if (at < e.buf.duration) s.start(t0, at); return [s, v]; };
    const W = one(kept.get(t.src), !dry), D = one(kept.get(t.dry), dry); live = { out, src: [W[0], D[0]], w: W[1], d: D[1] }; label(); cancelAnimationFrame(raf); tick();
  }
  play.onclick = () => { if (live) { want = false; halt(); draw(); } else start(); };
  tabs.forEach((b, i) => b.onclick = () => { const on = !!live || want; if (i !== sel) { halt(); at = 0; } sel = i; tabs.forEach((x, k) => x.setAttribute("aria-pressed", k === i)); $(".note").textContent = takes[i].note; onTake(takes[i].name); if (on) start(); else { draw(); load(takes[i].src).then(draw, () => {}); } });
  dryBtns.forEach(b => b.onclick = () => { dry = b.dataset.dry === "1"; dryBtns.forEach(x => x.setAttribute("aria-pressed", x === b)); if (live) { live.w.gain.setTargetAtTime(dry ? 0 : 1, ctx.currentTime, .015); live.d.gain.setTargetAtTime(dry ? 1 : 0, ctx.currentTime, .015); } load(takes[sel].dry).then(draw, () => {}); draw(); });
  const seek = t => { const on = !!live; halt(); at = Math.max(0, Math.min(dur() - .1, t)); draw(); if (on) start(); };
  cv.onclick = e => { if (dur()) { const r = cv.getBoundingClientRect(); seek((e.clientX - r.left) / r.width * dur()); } };
  cv.onkeydown = e => { const s = { ArrowLeft: -2, ArrowRight: 2 }[e.key]; if (s && dur()) { e.preventDefault(); seek(pos() + s); } };
  new ResizeObserver(draw).observe(cv);
  const near = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { near.disconnect(); load(takes[0].src).then(draw, () => {}); } }, { rootMargin: "100px" }); near.observe(root);
  addEventListener("pagehide", halt);
}
