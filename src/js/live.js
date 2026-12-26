// Puts the real plugin window (compiled for the browser) on the page. The window itself is silent: see playlive.js and listen.js.
import { ROOT } from "./shop.js";
const small = matchMedia("(pointer: coarse), (max-width: 820px)");
export function mount(spot) {
  const btn = spot.querySelector("button.open"); let run = null, token = 0, sheet = null, big = null, preset = spot.dataset.preset;
  const play = async (box, more) => (await import(ROOT + "live/plugin.js")).play(box, ROOT + "live/" + spot.dataset.live, { link: location.href, preset, ...more });
  const stop = () => { token++; run?.stop(); run = null; spot.classList.remove("on"); spot.querySelector(".box")?.remove(); };
  async function start() {
    if (small.matches || run) return; const mine = ++token, box = document.createElement("div"); box.className = "box"; spot.append(box); spot.classList.add("busy");
    try {
      const r = await play(box, { sized: (w, h) => { box.style.height = h + "px"; } });
      if (mine !== token) return r.stop(); run = r; spot.classList.add("on"); box.addEventListener("stopped", stop);
    } catch (e) { console.warn(e); box.remove(); } finally { if (mine === token) spot.classList.remove("busy"); }
  }
  const seen = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { seen.disconnect(); start(); } }, { rootMargin: "200px" }); seen.observe(spot);
  btn.onclick = async () => {
    const d = sheet = document.createElement("dialog"); d.className = "sheet"; d.innerHTML = `<div class="box"></div><p class="wait">Loading…</p><p class="flip">Turn your phone sideways to see it larger.</p><button class="go2" hidden>Play</button><button class="shut">Close</button>`;
    document.body.append(d); d.showModal(); d.querySelector(".shut").onclick = () => d.close();
    const sound = api.player, pb = d.querySelector(".go2"); let unwatch = () => {}; if (sound) { pb.hidden = false; pb.onclick = sound.toggle; unwatch = sound.watch((on, busy) => { pb.textContent = busy ? "Loading…" : on ? "Pause" : "Play"; }); }
    d.onclose = () => { unwatch(); big?.stop(); big = null; d.remove(); sheet = null; };
    try {
      const box = d.querySelector(".box"), r = await play(box, { fill: true, sized: (w, h) => { box.style.transform = `translateY(${Math.max(0, (box.clientHeight - h) / 2)}px)`; } });
      if (sheet !== d) return r.stop(); big = r; d.querySelector(".wait").remove();
    } catch (e) { if (sheet === d) d.querySelector(".wait").textContent = "This browser cannot show it. A current version of Safari, Chrome or Firefox can."; }
  };
  const api = {
    player: null, current: () => big || run,
    load(name) { preset = name; run?.load(name); },
    swap(id, name, alt, size, tall) {      // another plugin in the same place
      seen.disconnect(); stop(); spot.dataset.live = id; preset = name; const img = spot.querySelector("img"), src = spot.querySelector("source");
      src.srcset = `${ROOT}img/${id}-tall.webp`; [src.width, src.height] = tall; img.src = `${ROOT}img/${id}-wide.webp`; img.alt = alt; [img.width, img.height] = size; start();
    },
  };
  return api;
}
