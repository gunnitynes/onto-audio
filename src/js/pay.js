import { CONFIG } from "./config.js";
import { ROOT, ITEMS, cart, write, countryName } from "./shop.js";
import { quote, vatPrefix, cleanVatId } from "./tax.js";

let ready;
const paddle = () => ready ||= new Promise((ok, no) => {
  const s = document.createElement("script"); s.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
  s.onerror = () => { ready = null; s.remove(); no(new Error("The payment window could not be loaded.")); };
  s.onload = () => {
    if (CONFIG.paddle.environment === "sandbox") Paddle.Environment.set("sandbox");
    Paddle.Initialize({ token: CONFIG.paddle.token, eventCallback: e => { if (e.name === "checkout.completed") { write("paid", e.data?.transaction_id || true); cart.set([]); } } });
    ok(window.Paddle);
  };
  document.head.append(s);
});

/** Opens Paddle's window. Paddle asks for email, address and VAT number itself and is the seller on the invoice. */
export async function openPaddle(ids) {
  const items = ids.map(id => ({ priceId: CONFIG.paddle.prices[id], quantity: 1 }));
  if (!CONFIG.paddle.token || items.some(i => !i.priceId)) throw new Error("The payment window is not set up yet.");
  (await paddle()).Checkout.open({ items, settings: { displayMode: "overlay", theme: "dark", successUrl: ROOT + "order/" } });
}

/** The preview: writes a sample order on this device only. No payment details are asked for. */
export function testOrder({ ids, country, vatId, company }) {
  const gross = ids.reduce((s, id) => s + ITEMS[id].price, 0), q = quote(gross, country, vatId);
  const rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
  const plugins = [...new Set(ids.flatMap(id => ITEMS[id].of || [id]))];
  const order = {
    no: "TEST-" + rnd(6), at: Date.now(), country, countryName: countryName(country), ...q, gross,
    vatId: q.kind === "reverse" ? vatPrefix(country) + cleanVatId(country, vatId) : "", company: q.kind === "reverse" ? company : "",
    lines: ids.map(id => ({ name: ITEMS[id].name, price: ITEMS[id].price })),
    plugins: plugins.map(id => ({ id, name: ITEMS[id].name, key: `SAMPLE-${rnd(4)}-${rnd(4)}-${rnd(4)}` })),
  };
  write("order", order); cart.set([]); return order;
}
