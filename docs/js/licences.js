import { call, saved, orders, el, names, day, STATE, zip, copyButton } from "./licence.js"; import { ITEMS } from "./shop.js";
const $ = id => document.getElementById(id), shown = new Map();
function card(l) {
  const li = el("li", "licence"), h = el("h2", "", names(l)), k = el("p", "key"); k.append(el("code", "", l.key), " ", copyButton(l.key, `Copy the key for ${names(l)}`)); li.append(h, k); li.dataset.key = l.key;
  if (STATE[l.status]) { li.append(el("p", "bad", STATE[l.status])); return li; }
  li.append(el("p", "hint", `${l.computers.length} of ${l.seats} computers in use.${l.expires ? ` Test licence, ends ${day(l.expires)}.` : ""}`));
  const ul = el("ul", "computers"), err = el("p", "bad"); err.hidden = true; err.setAttribute("role", "alert");
  for (const c of l.computers) {
    const r = el("li"), t = el("div"), b = el("button", "btn ghost", "Remove"); t.append(el("strong", "", c.label), el("p", "hint", `Added ${day(c.added)}${c.offline ? ", without internet" : ""}`)); b.setAttribute("aria-label", `Remove ${c.label}`);
    let sure = false; b.onclick = async () => { if (!sure) { sure = true; b.textContent = "Press again to remove"; setTimeout(() => { sure = false; b.textContent = "Remove"; }, 5000); return; } b.disabled = true; try { put(await call("/remove", { key: l.key, machine: c.id })); } catch (e) { err.textContent = e.message; err.hidden = false; b.disabled = false; } };
    r.append(t, b); ul.append(r);
  }
  const d = el("p", "downloads", "Download: "); l.products.forEach((p, i) => { const a = el("a", "", ITEMS[p].name); a.href = zip(p); d.append(i ? ", " : "", a); }); li.append(ul, err, d); return li;
}
function put(l) { const li = card(l), old = shown.get(l.key); if (old) old.replaceWith(li); else $("mine").append(li); shown.set(l.key, li); }
$("find").onsubmit = async e => { e.preventDefault(); $("finderr").hidden = true; try { put(await call("/licence", { key: $("key").value })); $("key").value = ""; } catch (x) { $("finderr").textContent = x.message; $("finderr").hidden = false; } };
if (orders().length) saved().then(l => l.forEach(put)).catch(e => { $("finderr").textContent = e.message; $("finderr").hidden = false; });
