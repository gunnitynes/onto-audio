import { mount } from "./live.js"; import { listen } from "./listen.js"; import "./shop.js";
const stage = mount(document.querySelector("[data-live]")); listen(document.querySelector(".listen"), n => stage.load(n));
