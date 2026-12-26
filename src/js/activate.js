// Two ways in: a code from the plugin's "Activate in browser", or a request file from a computer without internet.
import { call, saved, orders, el, names } from "./licence.js"; import { ITEMS } from "./shop.js";
const $ = id => document.getElementById(id), code = (new URLSearchParams(location.search).get("code") || "").toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 8), fail = (id, e) => { $(id).textContent = e.message; $(id).hidden = false; };
let request = null;
async function offer(box, product) {      // the licences bought in this browser that fit this plugin
  let list = []; if (orders().length) try { list = (await saved()).filter(l => l.status === "active" && l.products.includes(product)); } catch {}
  const input = $(box + "key"), pick = $(box + "pick"); pick.replaceChildren(); if (!list.length) return;
  input.value = list[0].key; if (list.length > 1) { const s = el("select"); list.forEach(l => s.add(new Option(`${names(l)}, ${l.key.slice(-5)}`, l.key))); s.onchange = () => { input.value = s.value; }; const lab = el("label", "field", "Your licences"); lab.append(s); pick.append(lab); } else pick.append(el("p", "hint", "This is the key from your order."));
}
if (code) {
  $("offline").hidden = true; $("online").hidden = false; $("code").textContent = code.slice(0, 4) + " " + code.slice(4);
  try { const l = await call("/link/show", { code }); $("what").textContent = `${ITEMS[l.product].name} on ${l.label}`; if (l.done) { $("linkform").hidden = true; $("linkdone").hidden = false; } else { await offer("link", l.product); $("linkform").hidden = false; } } catch (e) { fail("linkerr", e); }
  $("linkform").onsubmit = async e => { e.preventDefault(); const b = $("linkgo"); b.disabled = true; $("linkerr").hidden = true; try { await call("/link/approve", { code, key: $("linkkey").value }); $("linkform").hidden = true; $("linkdone").hidden = false; $("linkdone").focus(); } catch (x) { fail("linkerr", x); } b.disabled = false; };
}
$("file").onchange = async () => {
  $("fileerr").hidden = true; $("fileform").hidden = true; request = null; const f = $("file").files[0]; if (!f) return;
  try {
    const m = /ONTO-REQ1\.([A-Za-z0-9_-]+)/.exec(f.size < 9000 ? await f.text() : ""); if (!m) throw 0;
    const r = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)))); if (!ITEMS[r.product] || !/^[0-9a-f]{64}$/.test(r.machine)) throw 0;
    request = r; $("filewhat").textContent = `${ITEMS[r.product].name} on ${r.label}`; $("fileform").hidden = false; await offer("file", r.product);
  } catch { fail("fileerr", new Error("This is not a request file. In the plugin choose No internet here, then Save request file.")); }
};
$("fileform").onsubmit = async e => {
  e.preventDefault(); $("fileerr").hidden = true; const b = $("filego"); b.disabled = true;
  try { const r = await call("/activate", { ...request, key: $("filekey").value, offline: true }), a = el("a"); a.href = URL.createObjectURL(new Blob([r.licence + "\n"], { type: "application/octet-stream" })); a.download = `${ITEMS[request.product].name}.ontolicence`; a.click(); $("filedone").hidden = false; } catch (x) { fail("fileerr", x); }
  b.disabled = false;
};
