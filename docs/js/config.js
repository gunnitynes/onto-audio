// The one switch between the preview and a real shop.
// "preview": a test payment that charges nothing. "paddle": Paddle's own payment window.
// The token here is Paddle's public client-side token, never an API key.
export const CONFIG = {
  provider: "preview",
  paddle: {
    environment: "sandbox",
    token: "",
    prices: { spindle: "", springboard: "", switchboard: "", seasick: "", "all-four": "" },
  },
};
