import { ROOT, ITEMS, cart, country, onChange, euro, euro2, percent, countryName, read, write } from "./shop.js";
import { quote, inEU, vatIdFits, vatPrefix } from "./tax.js"; import { CONFIG } from "./config.js"; import { openPaddle, testOrder } from "./pay.js";
const $ = id => document.getElementById(id), lines = $("lines"), biz = $("biz"), vid = $("vatid"), comp = $("company"), pay = $("pay"), dlg = $("payment");
biz.checked = read("biz", false); vid.value = read("vatid", ""); comp.value = read("company", "");
const vat = () => biz.checked ? vid.value : "";
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; };
function rows(box, q, gross) {
  box.replaceChildren(); const row = (a, b, c) => { const r = el("div", c); r.append(el("dt", "", a), el("dd", "", b)); box.append(r); };
  if (q.kind === "included") { row("Price without VAT", euro2(q.net)); row(`VAT, ${countryName(country.get())}, ${percent(q.rate)}`, euro2(q.tax)); }
  if (q.kind === "reverse") { row("Price with VAT", euro2(gross)); row("VAT removed (reverse charge)", "−" + euro2(gross - q.net)); }
  row("Total", euro2(q.total), "total");
}
function show() {
  const ids = cart.get(), c = country.get(), gross = cart.sum(), q = quote(gross, c, vat());
  $("empty").hidden = !!ids.length; $("full").hidden = !ids.length; lines.replaceChildren();
  for (const id of ids) {
    const it = ITEMS[id], li = el("li"), img = el("img"), mid = el("div"), a = el(it.of ? "strong" : "a", "name", it.name), x = el("button", "link", "Remove");
    img.src = ROOT + `img/${it.of ? "mark-x.svg" : id + "-poster.webp"}`; img.alt = ""; if (it.of) img.className = "bundle"; else a.href = ROOT + `plugins/${id}/`;
    x.setAttribute("aria-label", `Remove ${it.name}`); x.onclick = () => { cart.drop(id); $("carthead").focus(); };
    mid.append(a, el("p", "", it.of ? it.of.map(k => ITEMS[k].name).join(", ") : it.what), x); li.append(img, mid, el("span", "price", euro(it.price))); lines.append(li);
  }
  const b = ITEMS["all-four"]; $("swap").hidden = !(cart.isAllSingles()); $("swaptext").textContent = `You have all four. As a bundle they cost ${euro(b.price)}, which is ${euro(gross - b.price)} less.`;
  $("bizbox").hidden = !inEU(c); $("bizfields").hidden = !biz.checked; vid.placeholder = vatPrefix(c) + "…";
  const typed = vid.value.trim(), ok = vatIdFits(c, typed); $("vatsay").textContent = !typed ? `Starts with ${vatPrefix(c)}. With a valid number you pay the price without VAT.` : ok ? "The format is right. The number itself is checked when you pay." : `This does not look like a VAT number from ${countryName(c)}. VAT stays included.`;
  vid.setAttribute("aria-invalid", !!typed && !ok);
  $("where").textContent = q.kind === "elsewhere" ? `The price has no VAT in it. If a local sales tax applies where you live, it is shown before you pay.` : q.kind === "reverse" ? "Your company accounts for the VAT itself. The invoice says so." : "The price you see is the price you pay. The VAT is already in it.";
  rows($("sums"), q, gross);
}
$("swapbtn").onclick = () => cart.set(["all-four"]);
biz.onchange = () => { write("biz", biz.checked); show(); }; vid.oninput = () => { write("vatid", vid.value); show(); }; comp.oninput = () => write("company", comp.value);
pay.onclick = async () => {
  const ids = cart.get(); $("payerr").hidden = true; if (!ids.length) return;
  if (CONFIG.provider === "paddle") { pay.disabled = true; try { await openPaddle(ids); } catch (e) { $("payerr").textContent = e.message + " Nothing was charged. Please try again."; $("payerr").hidden = false; } pay.disabled = false; return; }
  const gross = cart.sum(), q = quote(gross, country.get(), vat()); rows($("paysums"), q, gross); $("paidname").value = read("name", ""); $("testerr").hidden = true; dlg.showModal();
};
$("payform").onsubmit = async e => {
  e.preventDefault(); const b = $("paynow"), name = $("paidname").value.trim(); write("name", name); b.disabled = true; b.textContent = "Making your licence..."; $("testerr").hidden = true;
  try { await testOrder({ ids: cart.get(), country: country.get(), vatId: vat(), company: comp.value.trim(), name }); location.href = ROOT + "order/"; }
  catch (x) { $("testerr").textContent = x.message; $("testerr").hidden = false; b.disabled = false; b.textContent = "TEST: buy without paying"; }
};
$("payno").onclick = () => dlg.close();
onChange(show);
