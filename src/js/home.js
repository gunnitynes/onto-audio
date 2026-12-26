import { mount } from "./live.js"; import { ITEMS } from "./shop.js";
const spot = document.querySelector("[data-live]"), stage = mount(spot), tabs = [...document.querySelectorAll("[data-show]")];
tabs.forEach(b => b.onclick = () => {
  if (b.getAttribute("aria-pressed") === "true") return; const id = b.dataset.show, it = ITEMS[id]; tabs.forEach(x => x.setAttribute("aria-pressed", x === b));
  document.getElementById("showline").textContent = it.line; const a = document.getElementById("showlink"); a.href = `plugins/${id}/`; a.textContent = `More about ${it.name}`;
  stage.swap(id, it.preset, `The ${it.name} window`, it.wide, it.tall);
});
