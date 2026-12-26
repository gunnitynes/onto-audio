// Cart, country and prices, shared by every page.
import { quote, VAT, COUNTRIES, guessCountry } from "./tax.js";
export const ROOT = new URL("../", import.meta.url).href;
export const ITEMS = JSON.parse(document.getElementById("items").textContent);
const mem = {};
export const read = (k, d) => { try { const v = localStorage.getItem("onto." + k); return v === null ? (k in mem ? mem[k] : d) : JSON.parse(v); } catch { return k in mem ? mem[k] : d; } };
export const write = (k, v) => { mem[k] = v; try { localStorage.setItem("onto." + k, JSON.stringify(v)); } catch {} };

const SINGLES = Object.keys(ITEMS).filter(id => !ITEMS[id].of);
export const cart = {
  get: () => { const l = read("cart", []); return Array.isArray(l) ? l.filter(id => ITEMS[id]) : []; },
  set(ids) { write("cart", ids.includes("all-four") ? ["all-four"] : [...new Set(ids)]); changed(); },
  add(id) { this.set([...this.get(), id]); },
  drop(id) { this.set(this.get().filter(x => x !== id)); },
  sum() { return this.get().reduce((s, id) => s + ITEMS[id].price, 0); },
  covers(id) { const c = this.get(); return c.includes(id) || (c.includes("all-four") && id !== "all-four"); },
  isAllSingles() { return SINGLES.every(id => this.get().includes(id)); },
};
export const country = {
  get() { const c = read("country", ""); return COUNTRIES.includes(c) ? c : guessCountry(Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.languages); },
  set(c) { write("country", c); changed(); },
};
const names = (() => { try { const d = new Intl.DisplayNames(["en"], { type: "region" }); return c => d.of(c); } catch { return c => c; } })();
export const countryName = c => names(c);
export const euro = cents => "€" + (cents % 100 ? (cents / 100).toFixed(2) : String(cents / 100));
export const euro2 = cents => "€" + (cents / 100).toFixed(2);
export const percent = r => r + " %";

const watchers = [];
export const onChange = f => { watchers.push(f); f(); };
function changed() { watchers.forEach(f => f()); }
addEventListener("storage", changed);
addEventListener("pageshow", e => { if (e.persisted) changed(); });

export function fillCountries(sel) {
  if (!sel.options.length) for (const c of [...COUNTRIES].sort((a, b) => names(a).localeCompare(names(b)))) sel.add(new Option(names(c), c));
  sel.value = country.get();
}
document.querySelectorAll("select[data-country]").forEach(s => { s.onchange = () => country.set(s.value); });

onChange(() => {
  const c = country.get(), n = cart.get().length;
  document.querySelectorAll("select[data-country]").forEach(fillCountries);
  document.querySelectorAll("[data-count]").forEach(e => { e.textContent = n ? String(n) : ""; e.hidden = !n; e.parentElement.setAttribute("aria-label", n ? `Cart, ${n} ${n === 1 ? "item" : "items"}` : "Cart, empty"); });
  document.querySelectorAll("[data-vatnote]").forEach(e => { e.textContent = c in VAT ? `${percent(VAT[c])} VAT included` : "Local tax, if any, is shown before you pay"; });
  document.querySelectorAll("[data-add]").forEach(b => {
    const on = cart.covers(b.dataset.add); b.classList.toggle("in", on);
    b.textContent = on ? "In your cart: check out" : b.dataset.label; if (b.dataset.name) b.setAttribute("aria-label", on ? `${b.dataset.name} is in your cart. Go to the cart` : `${b.dataset.label}: ${b.dataset.name}`);
  });
});
document.addEventListener("click", e => {
  const b = e.target.closest("[data-add]"); if (!b) return;
  if (cart.covers(b.dataset.add)) { location.href = ROOT + "cart/"; return; }
  cart.add(b.dataset.add);
  const say = document.getElementById("say"); if (say) say.textContent = `${ITEMS[b.dataset.add].name} was added to your cart.`;
});
