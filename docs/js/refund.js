import { read } from "./shop.js";
const $ = id => document.getElementById(id), f = $("withdraw"), o = read("order", null); if (o?.no) $("orderno").value = o.no;
f.onsubmit = e => { e.preventDefault(); $("cfno").textContent = $("orderno").value; $("cfmail").textContent = $("mail").value; f.hidden = true; $("confirm").hidden = false; $("confirm").focus(); };
$("back").onclick = () => { $("confirm").hidden = true; f.hidden = false; };
$("yes").onclick = () => { $("confirm").hidden = true; $("done").hidden = false; $("donetime").textContent = new Date().toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short" }); $("done").focus(); };
