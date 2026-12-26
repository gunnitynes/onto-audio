// The one switch between the preview and a real shop.
// "test": a TEST button instead of payment; the order, the licence keys and the activation are real, but nothing is charged.
// "paddle": Paddle's own payment window. The token here is Paddle's public client-side token, never an API key.
export const CONFIG = {
  provider: "test",
  licences: ["localhost", "127.0.0.1"].includes(location.hostname) ? "http://127.0.0.1:8787" : "https://onto-licences.gunnitynes.workers.dev",
  downloads: "https://github.com/gunnitynes/onto-audio/releases/download/test-edition/",
  paddle: {
    environment: "sandbox",
    token: "",
    prices: { spindle: "", springboard: "", switchboard: "", seasick: "", "all-four": "" },
  },
};
