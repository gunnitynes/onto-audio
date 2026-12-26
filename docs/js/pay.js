import { CONFIG } from "./config.js";
import { ROOT, cart, write } from "./shop.js"; import { call, remember } from "./licence.js";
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

/** The TEST button: a real order on the licence server, without any payment. It asks for no payment details. */
export async function testOrder({ ids, country, vatId, company, name }) {
  const reverse = quote(100, country, vatId).kind === "reverse";
  const o = await call("/test-order", { items: ids, country, name, vatId: reverse ? vatPrefix(country) + cleanVatId(country, vatId) : "", company: reverse ? company : "" });
  remember(o); write("latest", o.order); cart.set([]); return o;
}
