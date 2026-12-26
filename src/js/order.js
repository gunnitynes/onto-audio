import { ROOT, ITEMS, read, euro2, percent, countryName } from "./shop.js"; import { quote } from "./tax.js";
import { call, orders, remember, el, names, day, STATE, zip, copyButton, picture } from "./licence.js";
const $ = id => document.getElementById(id), show = id => ["none", "mail", "have", "wait"].forEach(x => { $(x).hidden = x !== id; });
const row = (a, b, c) => { const r = el("div", c); r.append(el("dt", "", a), el("dd", "", b)); $("receipt").append(r); };
function draw(o, link) {
  show("have"); $("got").replaceChildren(); $("receipt").replaceChildren(); const test = o.order.startsWith("TEST-");
  if (o.status === "refunded") { $("havehead").textContent = "This order was refunded"; $("havelead").textContent = "Its licence keys have stopped working. The plugins lock the next time they are online."; }
  else $("havelead").textContent = test ? "This was a test and nothing was charged. The keys are real test keys: they work for 60 days." : "Keep the key safe. It opens the plugin on up to three of your computers.";
  for (const l of o.licences) {
    const li = el("li", "licence"), k = el("p", "key bigkey"); li.append(el("p", "hint", l.products.length > 1 ? "One key opens all four plugins" : `Licence key for ${names(l)}`)); const c = el("code", "", l.key); k.append(c, " ", copyButton(l.key, `Copy the licence key for ${names(l)}`)); li.append(k); if (STATE[l.status]) li.append(el("p", "bad", STATE[l.status]));
    if (l.status === "active") for (const p of l.products) { const r = el("div", "dl"), a = el("a", "btn ghost", "Download for macOS"); a.href = zip(p); a.setAttribute("aria-label", `Download ${ITEMS[p].name} for macOS`); r.append(picture(p), el("strong", "name", ITEMS[p].name), a); li.append(r); }
    $("got").append(li);
  }
  $("line").textContent = `curl -fsSL ${ROOT}install.sh | sh -s -- ${[...new Set(o.licences.flatMap(l => l.products))].map(p => ITEMS[p].name).join(" ")}`; $("copyline").replaceChildren(copyButton($("line").textContent, "Copy the install line"));
  const gross = o.items.reduce((s, id) => s + ITEMS[id].price, 0), q = quote(gross, o.country, (o.vatId || "").slice(2));
  row("Order", o.order); row("Date", day(o.created)); if (o.country) row("Country", countryName(o.country)); if (o.company) row("Company", o.company); if (o.vatId) row("VAT number", o.vatId);
  for (const id of o.items) row(ITEMS[id].name, euro2(ITEMS[id].price)); if (q.kind === "included") { row("Price without VAT", euro2(q.net)); row(`VAT ${percent(q.rate)}`, euro2(q.tax)); } if (q.kind === "reverse") row("VAT removed (reverse charge)", "−" + euro2(gross - q.net));
  row("Total", euro2(q.total), "total"); if (test) row("Charged", "€0.00, this is a test");
  if (link) { $("keep").hidden = false; $("keeplink").replaceChildren(copyButton(link, "Copy the link to this order")); }
}
$("print").onclick = () => print();
async function start() {
  const [no, token] = location.hash.slice(1).split("."), latest = read("latest", ""), mine = token ? { order: no, token } : orders().find(o => o.order === latest) || orders()[0], paid = read("paid", null);
  if (mine) { const o = await call("/order", mine); remember(mine); draw(o, `${ROOT}order/#${mine.order}.${mine.token}`); return; }
  if (typeof paid === "string") for (let i = 0; i < 8; i++) { try { draw(await call("/order", { transaction: paid })); return; } catch (e) { if (e.code !== "order") throw e; } await new Promise(r => setTimeout(r, 2000)); }
  show(paid ? "mail" : "none");
}
show("wait"); start().catch(e => { if (e.code === "order") { show("none"); return; } $("waithead").textContent = "Your order could not be opened"; $("waittext").textContent = e.message; });
addEventListener("hashchange", () => location.reload());
