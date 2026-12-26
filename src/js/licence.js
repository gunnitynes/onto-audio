// Talks to the licence server, and remembers in this browser which orders were made here.
import { CONFIG } from "./config.js"; import { ROOT, ITEMS, read, write } from "./shop.js";
export async function call(path, body) {
  let r; try { r = await fetch(CONFIG.licences + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) }).then(x => x.json()); }
  catch { throw new Error("The licence server could not be reached. Check your connection and try again."); }
  if (r.error) throw Object.assign(new Error(r.message), { code: r.error });
  return r;
}
export const orders = () => { const l = read("orders", []); return Array.isArray(l) ? l.filter(o => o?.order && o.token) : []; };
export const remember = o => write("orders", [{ order: o.order, token: o.token }, ...orders().filter(x => x.order !== o.order)].slice(0, 20));
export const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; };
export const names = l => l.products.map(p => ITEMS[p]?.name || p).join(", ");
export const day = t => new Date(t * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
export const STATE = { active: "", refunded: "Refunded. This key no longer works.", expired: "This test licence has run out." };
export const zip = id => CONFIG.downloads + `${ITEMS[id].name}-macOS-VST3.zip`;
export function copyButton(text, what) {
  const b = el("button", "link", "Copy"); b.type = "button"; b.setAttribute("aria-label", what);
  b.onclick = async () => { try { await navigator.clipboard.writeText(text); b.textContent = "Copied"; } catch { b.textContent = "Select it and copy"; } setTimeout(() => { b.textContent = "Copy"; }, 2500); }; return b;
}
export const picture = id => { const i = el("img"); i.src = ROOT + `img/${id}-poster.webp`; i.alt = ""; return i; };
/** Every licence bought in this browser, newest first. Orders the server no longer knows are left out. */
export async function saved() {
  const all = await Promise.all(orders().map(o => call("/order", o).catch(e => { if (e.code === "order") return { licences: [] }; throw e; })));
  return all.flatMap(o => o.licences);
}
