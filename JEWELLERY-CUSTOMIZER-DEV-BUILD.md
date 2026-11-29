# Jewellery Customizer — M4 DEV Build (mock data)

**Date:** 29 November 2026 · **Theme:** DEV `190698750204` only · **DEV commit:** `23853ac1`.
No products/variants created, no real prices, no production assets/fonts, Rakhi + live theme + cart drawer untouched, nothing published.

## What this milestone did
Made the whole customizer **functional on development-only mock data**, with real ordering held until real products exist.

### Mock isolation (impossible to expose in production)
- New section setting **`dev_mock_mode`** (default **false**). Mock activates only when it's ON **and** no category is wired to a real product (`dev_on = dev_mock_mode AND no category has a product`). Connecting any real product auto-disables mock.
- Mock data lives **only** in the DEV theme's `page.custom-jewellery` template (25 category/chain/length/font blocks); it is not on the live theme.
- A red **"DEVELOPMENT PREVIEW — mock data, no real prices. Ordering disabled."** banner renders whenever dev mode is active.
- In dev mode: price shows **"—"** (never a fabricated amount); **real Add to Cart is hard-disabled** — the Confirm button builds the full line-item payload and displays it, but never POSTs to `/cart/add.js` (mock variant ids are synthetic).
- Mock fonts are **system fonts** (Georgia / Helvetica / cursive / Courier) — no invented production `.woff2`.

## Files changed (deployed to DEV `190698750204`, SHA-verified byte-exact)
| File | SHA-256 | Change |
|---|---|---|
| sections/custom-jewellery-builder.liquid | b20eaa07… | dev_mock_mode setting, `dev` flag, synthesised mock variants (chain×length), dev banner |
| assets/silverocean-jewellery.js | 1f708c53… | dev price placeholder, dev Add-to-Cart guard + payload display, dev confirm label |
| assets/silverocean-jewellery.css | 5361ad64… | dev banner + payload panel styles |
| snippets/jewellery-final-review.liquid | 0bcaa3ca… | dev payload `<pre>` element (hidden in production) |
| templates/page.custom-jewellery.json | 72abbca8… | 25 mock blocks (3 categories, 4 fonts, 9 chains, 9 lengths) + `dev_mock_mode: true` |

## Verification — local Playwright (headless Chromium), 33/33 checks PASS, 0 console/page errors
Rendered the real CSS+JS against a faithful DOM harness built from the same mock definition:
- Dev banner visible; first category active; price shows "—" (no fabricated price); Continue disabled until valid.
- Name → live preview updates; non-script font uppercases ("AARAV"), script font title-cases ("Aarav") with the script family applied.
- Chain + length selection; category switch swaps chains/lengths (necklace↔bracelet).
- Final review opens with correct Category/Name/Font/Chain/Length/Price (price = dev placeholder).
- Confirm (dev) shows the exact payload; **no network call**; config id matches `SJ-NL-*`; properties include Category/Name/Font/Chain/Length + `_sj_category`/`_font_id`/`_chain_id`/`_variant_id`/`_sj_bundle`/`_preview_url`; `_preview_url` carries `sj_preview=1`; confirm label marks cart disabled.
- Long name fits the stage (no clip); invalid chars stripped (`A@#b!2` → `Ab2`).
- Preview-mode (`?sj_preview=1&…`) adds `.sj-preview-mode`, hides controls, reconstructs the exact name.
- Mobile (390px): preview-first layout confirmed via screenshot; desktop: controls-left / sticky-preview-right.

## Genuinely functional now (on mock data)
All three category flows · 4-font selector (incl. script casing) · chain + length/size selectors · live name+font preview · mandatory final review · configuration validation + stable `SJ-<CAT>-<base36>` config id · full line-item-property + preview-reconstruction architecture · dev banner/isolation · error handling (JSON-parse guard, input sanitisation, max-length) · keyboard a11y (role/tabindex/Enter-Space, focus-visible) · responsive desktop + mobile · performant DOM-text preview (no canvas, deferred JS).

## Still requires REAL product data (M5+)
- Real Shopify products + **Chain × Length variants with real prices** (replaces synthesised mock variants; flip `dev_mock_mode` off).
- Real **transparent chain/base PNGs** (dev shows placeholder swatches / name-only preview).
- **Licensed `.woff2` fonts** for SJFont1..4 (dev uses system fonts).
- Enabling **real Add to Cart** (currently hard-disabled in dev).
- Gated **cart-drawer** property/preview rendering (not yet applied) + end-to-end order/Admin verification.
- A visual render **on Shopify** still needs the DEV preview page published (declined) — local Playwright stands in for now.

---

## M6 — Gated cart-drawer enhancement (29 Nov 2026)
**DEV theme commit:** `76ae2f7f` · **Changed file:** `snippets/so-cart-drawer.liquid` (the one shared file; DEV theme only).

### What changed (strictly additive, gated)
- Added `sjSpec(item)` + `sjEsc()` in the drawer JS, and a call to `sjSpec(item)` inside `rowHTML()`. It returns `''` unless the line's `item.properties._sj_category` is present, so only jewellery lines get extra markup.
- Jewellery lines now show **Category, Name, Font, Chain, Length/Size, Design ID (Configuration ID)** + a **"View your design"** link to `_preview_url`. Underscore-prefixed properties are never displayed; all values HTML-escaped.
- Added a `<style>` block using only new `.so-sj-*` classes (no existing selector touched).

### Safety / isolation
- Baseline reproduced and verified (`7eeaf2c9…`) before editing; new file hash `1cec9359…` (deployed hash matches).
- Rakhi lines (carry `_rakhi_bundle`, no `_sj_category`) and ordinary products render byte-for-byte as before.
- Live theme's `so-cart-drawer.liquid` untouched (only the DEV theme copy changed).
- Real Add to Cart stays disabled in dev mock mode — no cart POST, checkout, payment or order creation was performed; the gating was tested against a **stubbed** `/cart.js`, not a live cart.

### Verification — local Playwright, 14/14 PASS, 0 console errors
Drove the real drawer JS with a stubbed `/cart.js` holding a jewellery line, a Rakhi line, an ordinary line, and an XSS-probe jewellery line:
- 4 lines render; jewellery line shows one `.so-sj-spec` with all six fields + correct preview `href`; underscore props hidden; product title + qty still render.
- **Rakhi line has no `.so-sj-spec`** (unchanged); **ordinary line has no `.so-sj-spec`** (unchanged, qty 2 intact).
- Malicious `Name` (`<img onerror=…>`) is escaped — no `<img>` injected, `onerror` never executed.

### Still pending (M5/real-data)
Enabling real Add to Cart + verifying the drawer against a **real** cart line (needs real products/variants). The gating is proven in isolation; the real end-to-end cart→Admin path comes with M5.
