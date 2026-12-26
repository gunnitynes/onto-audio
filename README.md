# Onto Audio store

Prototype of the store that will live at onto.audio. Nothing can be bought yet.

- `build.py` holds the products, prices and texts. Run `python3 build.py` after any change; it writes `docs/`, which GitHub Pages serves.
- `src/js/tax.js` works out the VAT shown to the buyer.
- `src/js/config.js` switches from the test payment to Paddle: set `provider` to `"paddle"` and fill in the public client-side token and the five price IDs.
- `src/live/` holds the plugin windows compiled for the browser.
- In `build.py`, `PREVIEW = False` removes the strip at the top and lets search engines in.
- Before launch, fill in every highlighted part on the terms, privacy and company pages.

Look at it locally: `python3 -m http.server 8861 --directory docs`
