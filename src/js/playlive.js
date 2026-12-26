// Plays a recording through the plugin itself. The engine runs in the browser's audio thread; the window above is a second
// copy of the same plugin, which gets the same recording for its picture and passes on every knob that moves.
import { ROOT } from "./shop.js";
const RATE = 48000, REST = 12000;
// a download that fails is tried again twice; after that it is the connection's fault (net), never the browser's
const get = async (url, left = 2) => { try { const r = await fetch(url); if (!r.ok) throw 0; return await new Response(r.body).arrayBuffer(); } catch { if (!left) throw Object.assign(new Error("not loaded: " + url), { net: true }); await new Promise(ok => setTimeout(ok, 600)); return get(url, left - 1); } };
export function playLive(root, stage, giveUp) {
  const { id, preset, takes } = JSON.parse(root.querySelector("script").textContent), $ = s => root.querySelector(s), cv = $("canvas"), play = $(".play"), tabs = [...root.querySelectorAll("[data-take]")], onoff = [...root.querySelectorAll("[data-dry]")], vol = $("input[type=range]"), say = $(".note");
  const kept = new Map(), told = say.textContent; let ctx, rig = null, making = null, src = null, sel = 0, at = 0, t0 = 0, dry = false, slow = 0, rest = 0, fading = false, over = false, want = false, drawn = "";
  let sent = null, fed = null, fedTake = -1;      // what the sounding copy knows; which window has which recording
  const watchers = [];

  const context = () => { if (!ctx) { try { ctx = new AudioContext({ sampleRate: RATE, latencyHint: 0.05 }); } catch { ctx = new AudioContext(); } try { navigator.audioSession.type = "playback"; } catch {} } return ctx; };
  const take = i => { const f = takes[i].src; if (!kept.has(f)) { const e = {}; e.ready = get(ROOT + "audio/" + f).then(b => new OfflineAudioContext(2, 1, RATE).decodeAudioData(b)).then(b => { e.buf = b; const n = 400, c = b.getChannelData(0), s = Math.floor(b.length / n); e.peaks = Float32Array.from({ length: n }, (_, k) => { let m = 0; for (let j = k * s; j < (k + 1) * s; j += 5) m = Math.max(m, Math.abs(c[j])); return m; }); return e; }).catch(x => { kept.delete(f); throw x; }); kept.set(f, e); } return kept.get(f).ready; };
  const buf = () => kept.get(takes[sel].src)?.buf, dur = () => buf()?.duration || 0, pos = () => src && dur() ? (at + Math.max(0, ctx.currentTime - t0)) % dur() : at;

  /** the browser does not say why code for the audio thread failed to load: fetch the same files to find out */
  async function module(c, left = 2) {
    try { await c.audioWorklet.addModule(ROOT + `live/${id}-sound.js`); }
    catch (e) { if (!left) throw e; await Promise.all([`${id}-sound`, "sound-first", id, "sound"].map(f => get(ROOT + `live/${f}.js`))); await new Promise(ok => setTimeout(ok, 300)); return module(c, left - 1); }
  }
  async function make() {
    const c = context(); if (!c.audioWorklet || !window.AudioWorkletNode) throw new Error("no audio thread");
    const [wasm] = await Promise.all([get(ROOT + `live/${id}.wasm.gz`).then(b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()), module(c)]);
    const run = stage.current(), values = run ? read(run.M) : null; sent = values; fed = run;
    const node = new AudioWorkletNode(c, "onto-plugin", { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2, channelCountMode: "explicit", processorOptions: { wasm, values, preset } });
    const latency = await new Promise((ok, no) => { const t = setTimeout(() => no(new Error("too slow to start")), 20000); node.onprocessorerror = () => no(new Error("stopped")); node.port.onmessage = ({ data }) => { if (data.ready) { clearTimeout(t); if (!sent) sent = Float32Array.from(data.values); ok(data.latency); } else if (data.error) no(new Error(data.error)); }; });
    const into = c.createGain(), wet = c.createGain(), raw = c.createDelay(2), dryG = c.createGain(), out = c.createGain(); raw.delayTime.value = latency / c.sampleRate; wet.gain.value = dry ? 0 : 1; dryG.gain.value = dry ? 1 : 0; out.gain.value = loud();
    into.connect(node).connect(wet).connect(out); into.connect(raw).connect(dryG).connect(out); out.connect(c.destination);
    node.onprocessorerror = () => fail("error");
    node.port.onmessage = ({ data }) => { if (data.error) fail("error"); if (data.latency !== undefined) raw.delayTime.value = data.latency / c.sampleRate; if (data.load !== undefined) { root.dataset.load = data.load.toFixed(3); slow = data.load > .85 ? slow + 1 : 0; if (slow >= 2) fail("slow"); } };
    return { node, into, wet, dryG, out };
  }
  const loud = () => (vol.value / 100) ** 2;
  const read = M => { const p = M._web_values() >> 2; return M.HEAPF32.slice(p, p + M._web_count()); };

  /** once per picture: the window's knobs go to the sound, the recording's place goes to the window */
  function carry() {
    const run = stage.current(), M = run?.M;
    if (M && rig) {
      if (fed !== run) { fed = run; fedTake = -1; if (sent) sent.forEach((v, i) => { M._web_set(i, v); }); M._web_actions(); sent = null; }      // a window opened later takes over the settings you hear
      if (fedTake !== sel && buf()) { fedTake = sel; const b = buf(); for (let c = 0; c < 2; c++) { const p = M._web_loop(c, b.length, b.sampleRate) >> 2; M.HEAPF32.set(b.getChannelData(Math.min(c, b.numberOfChannels - 1)), p); } }
      const now = read(M), set = []; now.forEach((v, i) => { if (!sent || Math.abs(v - sent[i]) > 1e-7) set.push(i, v); }); const act = M._web_actions();
      if (set.length || act) { rig.node.port.postMessage({ set, act }); if (!src && (act || !fading)) wake(); } sent = now;
      M._web_follow(pos() * (buf()?.sampleRate || RATE), src ? 1 : 0);
    }
  }
  function wake() { clearTimeout(rest); fading = false; rig?.out.gain.cancelScheduledValues(0); rig?.out.gain.setTargetAtTime(loud(), ctx.currentTime, .01); ctx.resume(); if (!src) sleep(); }
  function sleep() { clearTimeout(rest); rest = setTimeout(() => { if (src || !rig) return; fading = true; rig.out.gain.setTargetAtTime(0, ctx.currentTime, .8); rest = setTimeout(() => { if (!src) ctx.suspend(); }, 6000); }, REST); }      // the echo may ring out first, but a held loop or tape hiss must not go on for ever
  function roll() {
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf(); s.loop = true; at = Math.min(at, dur() - .05); t0 = ctx.currentTime + .03; g.gain.value = 0; g.gain.setTargetAtTime(1, t0, .005); s.connect(g).connect(rig.into); s.start(t0, at); src = { s, g };
  }
  function halt() { if (!src) return; at = pos(); const o = src; src = null; o.g.gain.setTargetAtTime(0, ctx.currentTime, .008); o.s.stop(ctx.currentTime + .08); sleep(); }
  async function start() {
    if (over) return; want = true; context().resume(); label();      // inside the click, or the browser keeps it silent
    try { await Promise.all([take(sel), rig ? 0 : (making ||= make().then(r => { rig = r; }, e => { making = null; throw e; }))]); } catch (e) { console.warn(e); want = false; if (!e?.net) return fail("error"); say.textContent = "The sound could not be loaded. Check your connection and press play again."; label(); return; }
    if (!want || src || over) return; wake(); roll(); say.textContent = told; label();
  }
  function stop() { want = false; halt(); label(); }
  function fail(why) { if (over) return; over = true; stop(); try { rig?.node.port.postMessage({ stop: true }); ctx?.close(); } catch {} giveUp(why); }
  function label() { const on = !!src || want; play.classList.toggle("on", on); play.classList.toggle("busy", want && !src); play.setAttribute("aria-label", on ? "Pause" : "Play"); watchers.forEach(f => f(on, want && !src)); }
  function draw() {
    const d = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; if (!w) return; const p = pos(), key = [w, h, sel, dry, Math.round(p * 20), !!buf()].join(); if (key === drawn) return; drawn = key;
    cv.width = w * d; cv.height = h * d; const g = cv.getContext("2d"); g.scale(d, d); const pk = kept.get(takes[sel].src)?.peaks, x1 = dur() ? p / dur() * w : 0, n = Math.floor(w / 4);
    for (let i = 0; i < n; i++) { const v = pk ? pk[Math.floor(i / n * 400)] : 0, a = Math.max(1, v ** .75 * (h / 2 - 4)); g.fillStyle = i * 4 < x1 ? (dry ? "#fff" : "#00eed4") : "#6a6a6a"; g.fillRect(i * 4, h / 2 - a, 2, a * 2); }
    const m = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0"); $(".time").textContent = dur() ? `${m(p)} / ${m(dur())}` : ""; cv.setAttribute("aria-valuemax", Math.round(dur())); cv.setAttribute("aria-valuenow", Math.round(p)); cv.setAttribute("aria-valuetext", m(p));
  }
  const loop = () => { if (over) return; try { carry(); } catch (e) { console.warn(e); } draw(); requestAnimationFrame(loop); };
  const toggle = () => src || want ? stop() : start();
  play.onclick = toggle;
  addEventListener("pointerup", () => { if (src && ctx.state !== "running") ctx.resume(); });      // some browsers want one more touch before they give sound
  tabs.forEach((b, i) => b.onclick = () => { if (i === sel) return; const on = !!src || want; halt(); at = 0; sel = i; tabs.forEach((x, k) => x.setAttribute("aria-pressed", k === i)); if (on) start(); else take(i).catch(() => {}); });
  onoff.forEach(b => b.onclick = () => { dry = b.dataset.dry === "1"; onoff.forEach(x => x.setAttribute("aria-pressed", x === b)); if (rig) { rig.wet.gain.setTargetAtTime(dry ? 0 : 1, ctx.currentTime, .015); rig.dryG.gain.setTargetAtTime(dry ? 1 : 0, ctx.currentTime, .015); } });
  vol.oninput = () => { if (fading) return; rig?.out.gain.setTargetAtTime(loud(), ctx.currentTime, .015); };
  const seek = t => { const on = !!src; halt(); at = Math.max(0, Math.min(dur() - .1, t)); if (on) { wake(); roll(); label(); } };
  cv.onclick = e => { if (dur()) { const r = cv.getBoundingClientRect(); seek((e.clientX - r.left) / r.width * dur()); } };
  cv.onkeydown = e => { const s = { ArrowLeft: -2, ArrowRight: 2 }[e.key]; if (s && dur()) { e.preventDefault(); seek(pos() + s); } };
  const near = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { near.disconnect(); take(0).catch(() => {}); } }, { rootMargin: "300px" }); near.observe(root);
  addEventListener("pagehide", stop); loop();
  return { toggle, watch(f) { watchers.push(f); f(!!src || want, want && !src); return () => watchers.splice(watchers.indexOf(f), 1); } };
}
