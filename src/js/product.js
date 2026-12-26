import { mount } from "./live.js"; import { listen } from "./listen.js"; import "./shop.js";
const stage = mount(document.querySelector("[data-live]")), rec = document.querySelector(".listen"), rig = document.querySelector(".rig");
const recordings = () => listen(rec, n => stage.load(n));
if (!rig) recordings();
else import("./playlive.js").then(m => { stage.player = m.playLive(rig, stage, why => {
  rig.hidden = true; stage.player = null; const s = rec.closest("[data-instead]"); s.hidden = false; s.querySelector(".why").textContent = why === "slow" ? "This device is too slow to run the plugin live, so here are finished recordings of it." : "This browser could not run the plugin live, so here are finished recordings of it."; recordings();
}); });
