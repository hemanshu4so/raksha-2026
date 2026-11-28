# Jewellery Customizer — M3-Deploy Log

**Date:** 28 November 2026 · **Action:** Deployed the 13 data-free scaffold files to the DEV theme. No products/variants, no publish, Rakhi untouched, live untouched.

## Theme
- **DEV theme (deploy target):** `gid://shopify/OnlineStoreTheme/190698750204` — "Silver Ocean – Jewellery Customizer DEV" — `UNPUBLISHED`.
- **Live theme (not touched):** `gid://shopify/OnlineStoreTheme/189958095100` — role `MAIN`.
- **DEV theme commit (version):** `9c91a6ec25cc1f956027a343cbe0c686c9bb53bd` — "Add isolated jewellery customizer scaffold (data-free, pending state)". Not published; nothing awaiting publish.
- **Source:** the verified GitHub branch `claude/laughing-wozniak-bxgitz` (commit `27d8fd2`).

## Files deployed (13) with verified SHA-256 (theme == source)
| File | SHA-256 |
|---|---|
| sections/custom-jewellery-builder.liquid | 1e109b8b422a314f8dd129f86e2f5e47f955c5f3b83ce90db843c066c9e146c9 |
| snippets/jewellery-assets.liquid | 52160227285c6f9af65c27c4aa042010f65eab2dda56f129c29ed8c43f6aae79 |
| snippets/jewellery-category-selector.liquid | dc399ca3842bd34a3c5a361bbea39ed80fcacc710eef96005c0694b2b58b7509 |
| snippets/jewellery-name-input.liquid | 915fd0082e640c3ff91f89fa5263a79b2eff14fa6343aa3d1c5b79497c09d70b |
| snippets/jewellery-font-selector.liquid | be30368f19fc84058602c5557238beed83d2cf19590ed919b55d1b0ce58ca0a4 |
| snippets/jewellery-chain-selector.liquid | d8e032836583e2f9dbbc75648961fb106505d25167c599d96deaedd8a990947a |
| snippets/jewellery-length-selector.liquid | 348e0fe9ea0ee1adadd405025e4984271edef0e9f30da48f83b00df3f00bd701 |
| snippets/jewellery-live-preview.liquid | 4b9ebdc90021e7a0ee908ce6b9e5a276c1dfa83e1c2e9701ba224c61460b2766 |
| snippets/jewellery-price-summary.liquid | cff11d750efdcb22047f3a8bb39233e325d95436d60400917bfa8d03eb8d8e61 |
| snippets/jewellery-final-review.liquid | b70c33754485869b964788351e7938cdc3568c31b406d0f2513e6bda8c2b1beb |
| assets/silverocean-jewellery.css | 6e0319d272c27fa013f0333183c102ac59767928d6fd425be8d93eb4dbe56388 |
| assets/silverocean-jewellery.js | 41882a35d8fce1d9c7261e24f5840a7a0f4b69b27b34b02fc15f937df247c1e2 |
| templates/page.custom-jewellery.json | 17144f2b5ee4bc2050a1cd98bf2026127f9598d6a858b0255a046dbbdc65cb99 |

Every deployed hash equals the committed GitHub source hash → byte-exact deploy.

## Verification results
- **Commit accepted:** all 13 saved, `pushErrors: []`, `rejectedReason: null` → Shopify's save-time Liquid/JSON validation passed (no fatal Liquid or JSON errors).
- **Section schema JSON:** VALID (parsed with `jq` on the theme).
- **Page template JSON:** VALID (parsed with `jq` on the theme).
- **Engine JS:** `node --check` passed (same bytes as deployed, SHA-verified).
- **Pending-state wiring present:** `.sj-pending` in section + CSS; `data-sj-pending` set by JS when no categories configured.
- **Shared cart drawer unmodified:** `snippets/so-cart-drawer.liquid` SHA on DEV (`7eeaf2c9…`) == live (`7eeaf2c9…`); zero `_sj_category` references. The gated cart change is NOT applied yet (by design).
- **Rakhi untouched:** all 5 Rakhi file hashes identical on DEV and live.
- **Live untouched:** no `custom-jewellery*` / `jewellery-*` / `sj-font-*` files on live; `templates/page.custom-jewellery.json` absent on live.

## Known limitations / not done (by design or blocked)
- **Live visual render of the pending state: not captured.** A template file does not create a storefront route — a **Page** (handle `custom-jewellery`) must be bound to the `page.custom-jewellery` template for `/pages/custom-jewellery` to render. No Page was created (outside the file-deploy scope). The `theme_screenshot` service also returned a transient error on two attempts. Static verification stands in for this until a Page is bound.
- **Runtime JS-error check** similarly pends a renderable page/preview.
- Customizer remains **pending/data-free**: no products, chains, lengths, prices, fonts or images wired (Blueprint §H still outstanding).
- Fonts `assets/sj-font-01..04.woff2` not present (licensed files pending) — `@font-face` falls back gracefully.

## Preview page (M3-deploy addendum, 28 Nov 2026)
- Existing page `custom-jewellery` (`gid://shopify/Page/136572928252`) is bound to the OLD `design-your-own` template and was NOT touched.
- Created one new draft preview page (approved, Option 2):
  - **Page ID:** `gid://shopify/Page/168286716156`
  - **Title:** Custom Jewellery DEV Preview · **Handle:** `custom-jewellery-dev`
  - **Template:** `custom-jewellery` (→ `templates/page.custom-jewellery.json`)
  - **Visibility:** unpublished (`isPublished: false`)
- Store myshopify domain: `iephyz-fj.myshopify.com`.
- Preview URL (DEV theme): `https://iephyz-fj.myshopify.com/pages/custom-jewellery-dev?preview_theme_id=190698750204`

### Render result — BLOCKED by unpublished page
- `theme_screenshot` of the preview URL (desktop + mobile) returned the theme's **404 page** ("This page has wandered off").
- Cause: Shopify returns 404 for an **unpublished** page on the storefront, even through a theme-preview URL. The customizer section therefore did not render.
- Per the standing instruction, the page was NOT published. A live storefront screenshot of the pending state requires either publishing the page (declined) or viewing via the authenticated Admin theme-editor preview (not capturable by `theme_screenshot`).
- Static verification (file hashes, schema/template JSON validity, commit acceptance, pending wiring, Rakhi/cart-drawer/live integrity) remains the authoritative evidence that the scaffold deployed correctly.
