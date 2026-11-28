# Silver Ocean — Jewellery Customizer · Phase 3 Pre-Flight & Change List

**Date:** 28 November 2026 · **Status:** BUILD GATE — not started. No theme written, no store changes, nothing published.

## 1. Source of truth — verified present
- `JEWELLERY-CUSTOMIZER-AUDIT.md` ✓ (in workspace)
- `JEWELLERY-CUSTOMIZER-PHASE2-BLUEPRINT.md` ✓ (in workspace)

## 2. Theme landscape
- **Live / MAIN (DO NOT TOUCH):** `gid://shopify/OnlineStoreTheme/189958095100` — "PREVIEW — Partial COD + Prepaid 5% messaging".
- **Dev theme for this project:** **NONE confirmed.** ~20 other themes exist (logins, SEO vXX, DemiFine WIPs, backups); none is designated for the jewellery customizer. A dedicated duplicate must be chosen/created and recorded before any file is written.
- All development must occur on that duplicate. The dev theme must **not** be published.

## 3. Rakhi protected baseline — must remain byte-for-byte unchanged
- `sections/rakhi-configurator.liquid`
- `assets/silverocean-rakhi-configurator.js`
- `assets/silverocean-raksha.css`
- `snippets/raksha-assets.liquid`
- `templates/page.personalised-rakhi.json`
- Supporting `sections/raksha-*.liquid`
- Base/add-on products: Personalised Rakhi (`9375197102332`) + the four `*-rakhi-add-on` products — not to be altered.

## 4. Clean-slate confirmation
- No `sections/custom-jewellery-*`, no `assets/silverocean-jewellery.*`, no `assets/sj-*` exist in the theme (Phase 1 search found only Rakhi customizer files).
- No `custom-name-necklace` / `custom-name-mangalsutra` / `custom-name-bracelet` products exist yet.

## 5. Planned implementation change list (to execute AFTER gate clears)
**New files (isolated, parallel to Rakhi):**
- `sections/custom-jewellery-builder.liquid` (+ schema, + preview-mode)
- `snippets/jewellery-assets.liquid`
- `snippets/jewellery-category-selector.liquid`
- `snippets/jewellery-name-input.liquid`
- `snippets/jewellery-font-selector.liquid`
- `snippets/jewellery-chain-selector.liquid`
- `snippets/jewellery-length-selector.liquid`
- `snippets/jewellery-live-preview.liquid`
- `snippets/jewellery-price-summary.liquid`
- `snippets/jewellery-final-review.liquid`
- `assets/silverocean-jewellery.css`
- `assets/silverocean-jewellery.js`
- `assets/sj-font-01.woff2` … `sj-font-04.woff2`
- `templates/page.custom-jewellery.json`

**Modified (the ONLY shared file):**
- `snippets/so-cart-drawer.liquid` — add jewellery property + preview rendering, **gated on the `_sj_category` marker** so Rakhi/all other lines are unchanged.

**Admin (requires explicit approval; not on live without sign-off):**
- Create products `custom-name-necklace`, `custom-name-mangalsutra`, `custom-name-bracelet` with Chain × Length variants + confirmed prices.
- Upload chain/base images to Content → Files.

## 6. BUILD GATE — missing inputs (all currently unmet)
1. Necklace: chain list + transparent PNG assets.
2. Mangalsutra: chain list + transparent PNG assets (black beads in-asset).
3. Bracelet: chain list + transparent PNG assets.
4. Exact chain × length/size combinations per category.
5. Final price for every valid combination (INR).
6. Exact bracelet size options.
7. Four licensed `.woff2` font files (or written approval to reuse the Google-Fonts stack).
8. Real base/pendant/name-plate images + name-positioning references per category.
9. Designated/approved **dev theme** (duplicate, not live).
10. Approval to create the three products (and whether on live or a trial/dev context).

## 7. What will NOT be done until inputs arrive
- No invented chains, prices, sizes, fonts or jewellery designs.
- No fake/placeholder final product artwork.
- No customer-facing or partially-working customizer launched.
- No live-theme edit, no publish, no product creation without explicit approval.
