import { ROOT, read, euro2, percent } from "./shop.js";
const $ = id => document.getElementById(id), o = read("order", null), paid = read("paid", null), el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; };
if (o && o.plugins) {
  $("have").hidden = false; $("none").hidden = true;
  for (const p of o.plugins) {
    const li = el("li"), img = el("img"), mid = el("div"), b = el("button", "btn ghost", "Download for macOS"), k = el("code", "", p.key), c = el("button", "link", "Copy key"); img.src = ROOT + `img/${p.id}-poster.webp`; img.alt = "";
    b.onclick = () => { b.textContent = "Downloads are off in the preview"; }; c.setAttribute("aria-label", `Copy the licence key for ${p.name}`); c.onclick = async () => { try { await navigator.clipboard.writeText(p.key); c.textContent = "Copied"; } catch { getSelection().selectAllChildren(k); c.textContent = "Selected"; } };
    const key = el("p", "key", "Licence key "); key.append(k, " ", c); mid.append(el("strong", "name", p.name), key); li.append(img, mid, b); $("got").append(li);
  }
  const row = (a, b, c) => { const r = el("div", c); r.append(el("dt", "", a), el("dd", "", b)); $("receipt").append(r); };
  row("Order", o.no); row("Date", new Date(o.at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })); row("Country", o.countryName); if (o.company) row("Company", o.company); if (o.vatId) row("VAT number", o.vatId);
  for (const l of o.lines) row(l.name, euro2(l.price)); if (o.kind === "included") { row("Price without VAT", euro2(o.net)); row(`VAT ${percent(o.rate)}`, euro2(o.tax)); } if (o.kind === "reverse") row("VAT removed (reverse charge)", "−" + euro2(o.gross - o.net)); row("Total", euro2(o.total), "total");
  $("print").onclick = () => print();
} else if (paid) { $("none").hidden = true; $("mail").hidden = false; }
