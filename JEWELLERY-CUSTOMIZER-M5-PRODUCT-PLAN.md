# Jewellery Customizer — M5 Product & Variant Creation Plan (planning only)

**Date:** 29 November 2026 · **Status:** PLAN ONLY — no products/variants created, no invented prices/chains/sizes, DEV-only + live-theme safety intact.
**Builds on:** the deployed DEV build (M4) + gated cart drawer (M6) on theme `190698750204`.

> This plan documents **structure and format** only. Every real value (chain names, sizes, prices, images, copy) is marked **[SUPPLY]** and must come from Silver Ocean. Nothing here is invented.

---

## 0. How the engine connects to real variants (the contract to design against)

The customizer is already built to consume real Shopify products with **no code changes** — it is wired by Theme-Editor blocks + product pickers. The binding rules the products must satisfy:

1. **Two options per product:** Option 1 = **Chain**, Option 2 = **Length/Size**. (Shopify allows 3; we use 2. Name/Font/Design are *customization*, never variants.)
2. **Variant resolution is by option-value string equality, not by variant ID.** The engine picks the variant whose option values contain **both** the selected chain's `option_value` **and** the selected length's `option_value` (position-independent). So:
   - A `chain` block's **`option_value`** must equal the product's Chain option value **exactly** (case- and character-exact, including the `"` in `16"`).
   - A `length` block's **`option_value`** must equal the product's Length/Size option value **exactly**.
   - This means **there is no fragile list of variant IDs to maintain** — connect the product in the block and keep the option-value strings in sync. (The resolved variant's real ID is still what is posted to cart and is recorded as `_variant_id`.)
3. **Price is Shopify-authoritative:** the engine reads `variant.price` and displays it; checkout always uses the real variant price. No client-side pricing.
4. **Availability:** `variant.available` drives the UI — unavailable (chain×length) cells are disabled and cannot be ordered.
5. **Made-to-order:** inventory should not block ordering (see §Inventory).

**Going-live switch:** setting a category block's **product** picker turns that category "real" (`pending:false`, real variants). When **any** category has a product, `dev_mock_mode` auto-disables (`dev_on=false`) → mock gone, real prices shown, **real Add to Cart enabled**, dev banner removed. (See §Technical changes.)

---

## A. Per-product specification (same structure ×3)

Repeat this block for **Custom Name Necklace**, **Custom Name Mangalsutra**, **Custom Name Bracelet**. Category keys are fixed in the engine: `necklace`, `mangalsutra`, `bracelet`.

### A.1 Product title & description structure
- **Title:** [SUPPLY] (suggested: "Custom Name Necklace — 925 Silver", etc.)
- **Handle:** `custom-name-necklace` / `custom-name-mangalsutra` / `custom-name-bracelet` (suggested; confirm).
- **Description structure** (template — fill the bracketed parts):
  - Lead line: what it is + material ("Certified 925 Silver").
  - How personalisation works (choose chain, length, name, font — one line).
  - **Manufacturing & delivery:** must match the customizer copy exactly → *"Manufacturing takes 4–5 business days after order confirmation. Courier transit time is additional and depends on the delivery location and courier service."*
  - Care + certification note.
  - *Note:* the description is catalog copy; the customizer does not read it, so it can't break anything.
- **Product type / vendor / tags:** [SUPPLY] (suggested type: "Personalised Jewellery"; tag e.g. `custom-jewellery` for collection filtering).
- **Status:** create as **Draft** until wired + verified on DEV; publish is a later gated step.

### A.2 Shopify option names & variant matrix
- **Option 1 name:** `Chain` · **Option 2 name:** `Length` (necklace/mangalsutra) or `Size` (bracelet). [confirm exact labels]
- **Variant matrix:** every **Chain × Length/Size** pair = one variant with its own price. Matrix size = (#chains) × (#lengths). With 3–4 chains × 3 lengths ≈ 9–12 variants — far under all limits.

### A.3 Chain × Length/Size combinations — fill one row per real combination
| Chain (display) | Chain `option_value` (exact) | `chain_key` (slug) | Length/Size (display) | Length `option_value` (exact) | `length_key` (slug) | Price (INR) |
|---|---|---|---|---|---|---|
| [SUPPLY] | [SUPPLY] | [SUPPLY] | [SUPPLY] | [SUPPLY] | [SUPPLY] | [SUPPLY] |

- **Rule:** the `option_value` columns must match the Shopify variant option values **character-exact**. The `*_key` slugs are short lowercase ids used only in the preview/order link (e.g. `cable`, `18in`); they can be anything stable and URL-safe.
- Mark any **unavailable** combination so it is created as unavailable (or not created) — the engine will disable it.

### A.4 SKU naming convention (suggested format — values are placeholders)
- Pattern: `SO-<CAT>-<CHAINCODE>-<SIZECODE>`
  - `<CAT>` ∈ `NL` (necklace), `MS` (mangalsutra), `BR` (bracelet).
  - `<CHAINCODE>` = short uppercase chain code [SUPPLY], `<SIZECODE>` = size/length code [SUPPLY].
  - Example **format** (not real data): `SO-NL-CABLE-16`, `SO-BR-ROPE-M`.
- SKUs are for Silver Ocean's own tracking; the **customizer does not read SKUs** (it resolves by option value). Keep them if useful for manufacturing/inventory.

### A.5 Variant ID mapping requirements
- **No manual ID mapping needed.** After creation, the section serialises the connected product's variants automatically; resolution is by option-value membership. The only "mapping" to maintain is **option-value string parity** between the Shopify variant and the chain/length block `option_value` (§A.3).
- The resolved variant's real ID is posted to `/cart/add.js` and recorded as the `_variant_id` line-item property for Admin traceability.

### A.6 Configuration block mapping (Theme Editor, DEV theme section)
One **Category** block + N **Chain** blocks + M **Length** blocks per product; 4 **Font** blocks shared across all categories.

| Block | Field | Value to set |
|---|---|---|
| Category | `cat_key` | `necklace` / `mangalsutra` / `bracelet` (fixed) |
| Category | `label` | display label [SUPPLY] |
| Category | **`product`** | the real Shopify product (the go-live switch) |
| Category | `base_image` | base/name-plate transparent PNG (Files) [SUPPLY] |
| Category | `stage_aspect` | preview aspect, e.g. `3/4` (necklace/MS), `4/3` (bracelet) [confirm] |
| Category | `name_x/name_y/name_max_w/name_base_px/name_rotate/name_color` | name anchor on the base image [SUPPLY or accept defaults] |
| Chain | `cat_key`, `label`, `chain_key`, **`option_value`**, `image` | per §A.3 + transparent chain PNG |
| Length | `cat_key`, `label`, `length_key`, **`option_value`** | per §A.3 |
| Font | `label`, `css_family` (`SJFont1..4`), `is_script` | per §C |

### A.7 Required product images & jewellery asset specifications
- **Catalog image** (Shopify product gallery): [SUPPLY] standard product photo(s).
- **Customizer preview assets** (Files → image-picker blocks, **transparent PNG**, PNG-24+alpha):
  - **Base/name-plate** per category (if the design shows a plate/pendant): [SUPPLY].
  - **One chain PNG per chain** [SUPPLY] — necklace/bracelet chains; **mangalsutra chains must render the black beads in the asset itself**.
  - Spec: ~1000–1400px long edge (≈2× display), colour/lighting consistent within a category, trimmed to consistent padding so layers align, ≤~300 KB each.
  - Naming (Files is flat): `sj-necklace-chain-cable.png`, `sj-mangalsutra-chain-single.png`, `sj-bracelet-base.png`, etc.
  - **Name-position reference** per category: where the name sits + max width (feeds the anchor fields).
- **Rule:** no stock/generic images as final previews. Until real PNGs exist, that category stays on dev placeholders and is **not** wired to a product.

### A.8 Price input format
- Per-variant price in **INR**, decimal with 2 places in Admin (e.g. `2499.00`); via GraphQL `productVariantsBulkCreate`, `price` is a **string decimal** (`"2499.00"`).
- The engine stores/reads cents; **do not** enter prices in the theme — price lives only on the Shopify variant.
- Optional compare-at price [SUPPLY if used]. No client-side price math anywhere.

### A.9 Inventory & fulfilment considerations
- **Made-to-order:** set each variant's inventory policy to **"Continue selling when out of stock"** (or do not track inventory) so ordering is never blocked — mirrors the existing "Personalised Rakhi" product.
- **Fulfilment:** manual/handmade; **4–5 business days manufacturing + courier separate** (consistent wording already in the customizer, review, and product description).
- **Requires shipping:** yes; **weight** [SUPPLY] if courier needs it. Not a digital product.
- Each customized item is its own cart line (own Configuration ID) → separate made-to-order records.

### A.10 Line-item properties & Admin order data mapping (already implemented)
On add-to-cart the engine writes, per line:
- **Customer-visible:** `Category`, `Name`, `Font`, `Chain`, `Length`, `Configuration ID`.
- **Admin-only (`_` hidden from customer, visible in Admin):** `_sj_category` (also the cart-drawer gate), `_font_id`, `_chain_id`, `_length_id`, `_variant_id`, `_sj_bundle`, `_preview_url`.
- **Admin order view → manufacturing:** the team reads **Category / Name / Font / Chain / Length / Configuration ID** directly on the line, and opens **`_preview_url`** to reconstruct the exact approved design. The cart drawer (M6) shows the same spec + "View your design" before checkout. No code change needed — this already works once real lines exist.

---

## B. Technical changes required to connect real variants later (M5 execution steps)
1. **Create the 3 products** (Draft) with Option1 `Chain` × Option2 `Length`/`Size` and per-variant INR prices + made-to-order inventory. (Admin UI, or `productCreate` + `productVariantsBulkCreate` via GraphQL — all gated by your approval.)
2. **Upload assets to Files** (transparent chain/base PNGs) and the **licensed `.woff2`** fonts to `assets/` (`sj-font-01..04.woff2`).
3. **Wire the DEV section blocks:** set each Category block's **product**, base image + anchor; set each Chain/Length block's **`option_value`** (exact), slug, and image. (Replaces the mock blocks.)
4. **Turn OFF `dev_mock_mode`** on the section → `dev_on=false` → mock + banner gone, real prices shown, **real Add to Cart enabled** automatically.
5. **Font css_family** → point the 4 font blocks at `SJFont1..4` (now backed by real woff2).
6. **Verify on DEV** (still unpublished): real add-to-cart → cart-drawer spec + preview link → **Shopify Admin order** shows all properties + working `_preview_url`. (Local Playwright can't hit a real cart, so this step is the first that needs a real cart on DEV.)
7. **Production page decision** (choose at M5/M7): a new `/pages/custom-jewellery` bound to the `custom-jewellery` template, **or** re-point the existing `custom-jewellery` page — your call; neither is done without approval.
8. **Publish gate (M7):** separate explicit approval before anything goes live.

**No engine/section/cart code changes are required** to go live — only data (products, option values, images, fonts) and the `dev_mock_mode` toggle. If a chain/length `option_value` ever mismatches the variant, that combination simply resolves to "no variant" (Continue disabled) — a safe failure, easy to spot in DEV testing.

---

## C. Fonts (decision needed)
- The engine uses 4 stable slots **`SJFont1..4`** (CSS `@font-face` already declared, pointing at `assets/sj-font-01..04.woff2` — currently absent → graceful fallback; dev build uses system fonts).
- **Supply:** 4 licensed `.woff2` files **or** approve continuing with a web-font fallback. Each font block needs: display label, `css_family` (`SJFont1`…), and `is_script` (true for script fonts → name is Title-cased; false → UPPERCASE).

---

## D. Checklist — information to supply (makes M5 execution turnkey)
Per category (necklace / mangalsutra / bracelet):
- [ ] Final **product title + description** copy (+ product type/tags, weight if needed).
- [ ] The **chains** (3–4): display label · exact Shopify `option_value` · `chain_key` slug · **transparent PNG** (mangalsutra: beads in-asset).
- [ ] The **lengths/sizes**: display label · exact `option_value` · `length_key` slug.
- [ ] **Price (INR)** for **every** chain×length cell (+ any unavailable combos to exclude).
- [ ] **Base/name-plate PNG** + **name-position reference** (anchor x%, y%, max-width%, base px, rotation, colour) — or "use defaults".
- [ ] Preferred **SKU codes** (optional; or accept the `SO-<CAT>-<CHAIN>-<SIZE>` pattern).
Global:
- [ ] **4 licensed `.woff2` fonts** (or approve the web-font fallback) + each font's label + script/non-script.
- [ ] **Production page** decision (new page vs re-point existing) — for later.
- [ ] Explicit **go-ahead to create the 3 products** (Draft) when the above is ready.

Once this checklist is filled, M5 execution is: create products → upload assets/fonts → set block values → flip `dev_mock_mode` off → verify on DEV → (M7) publish gate.
