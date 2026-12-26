import { read } from "./shop.js"; import { call, orders } from "./licence.js";
const $ = id => document.getElementById(id), f = $("withdraw"), latest = read("latest", ""); if (latest) $("orderno").value = latest;
f.onsubmit = e => { e.preventDefault(); $("wderr").hidden = true; $("cfno").textContent = $("orderno").value; $("cfmail").textContent = $("mail").value; f.hidden = true; $("confirm").hidden = false; $("confirm").focus(); };
$("back").onclick = () => { $("confirm").hidden = true; f.hidden = false; };
$("yes").onclick = async () => {
  const no = $("orderno").value.trim().toUpperCase(), o = orders().find(x => x.order === no); $("yes").disabled = true; $("wderr").hidden = true;
  try { if (!o) throw new Error("This order was not made in this browser. In the test store, open this page in the browser you ordered with."); const r = await call("/withdraw", o); $("confirm").hidden = true; $("done").hidden = false; $("donetime").textContent = new Date(r.at * 1000).toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short" }); $("done").focus(); }
  catch (e) { $("wderr").textContent = e.message; $("wderr").hidden = false; }
  $("yes").disabled = false;
};
