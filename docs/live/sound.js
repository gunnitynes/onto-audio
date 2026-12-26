// Runs in the browser's audio thread: the plugin's own engine, without its window.
import "./sound-first.js";
registerProcessor ("onto-plugin", class extends AudioWorkletProcessor {
  constructor ({ processorOptions: o }) {
    super(); this.on = false; this.gone = false; this.busy = this.blocks = 0;
    this.port.onmessage = ({ data }) => {
      if (data.stop) { this.gone = true; return; }
      if (!this.on) return;
      const M = this.M; if (data.set) for (let i = 0; i < data.set.length; i += 2) M._web_set (data.set[i], data.set[i + 1]);
      if (data.act) for (let a = 1; a < 32; ++a) if (data.act & (1 << a)) M._web_do (a);
    };
    this.start (o).catch (e => this.port.postMessage ({ error: String (e?.message || e) }));
  }
  async start ({ wasm, values, preset }) {
    const M = this.M = await globalThis.ontoMake ({ wasmBinary: new Uint8Array (wasm), print: () => {}, printErr: () => {} });
    const n = M._web_engine (sampleRate, 128); if (values && n !== values.length) throw new Error ("not the same plugin");
    if (values) values.forEach ((v, i) => M._web_set (i, v));
    else { const k = M.ccall ("web_programs", "string", [], []).split ("\n").findIndex (s => s.trim().toLowerCase() === preset.toLowerCase()); if (k >= 0) M._web_program (k); }
    const latency = this.late = M._web_ready(); this.at = [M._web_channel (0) >> 2, M._web_channel (1) >> 2]; this.on = true; const p = M._web_values() >> 2; this.port.postMessage ({ ready: true, latency, values: M.HEAPF32.slice (p, p + n) });
  }
  process ([input], [output]) {
    if (this.gone) return false; if (!this.on) return true;
    const t = Date.now(), M = this.M, n = output[0].length;
    for (let c = 0; c < 2; ++c) { const s = input[c] || input[0], h = M.HEAPF32; if (s) h.set (s, this.at[c]); else h.fill (0, this.at[c], this.at[c] + n); }
    try { M._web_render(); } catch (e) { this.gone = true; this.port.postMessage ({ error: String (e?.message || e) }); return false; }
    for (let c = 0; c < 2; ++c) output[c].set (M.HEAPF32.subarray (this.at[c], this.at[c] + n));
    const late = M._web_latency ? M._web_latency() : this.late; if (late !== this.late) this.port.postMessage ({ latency: this.late = late });      // a quality switch may change it
    // a clock of whole milliseconds is fair over many blocks
    this.busy += Date.now() - t; if (++this.blocks * 128 >= sampleRate * 2) { this.port.postMessage ({ load: this.busy / (this.blocks * 128000 / sampleRate) }); this.busy = this.blocks = 0; }
    return true;
  }
});
