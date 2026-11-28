# Silver Ocean — Personalised Jewellery Customizer
## Phase 2 Implementation Blueprint

**Role:** senior Shopify/Liquid + frontend + e‑commerce systems engineer
**Date:** 28 November 2026
**Status:** PLANNING ONLY — no code written, no theme files touched, no store changes. Awaiting explicit approval before any Phase 3 build.
**Builds on:** `JEWELLERY-CUSTOMIZER-AUDIT.md` (Phase 1).

> **Guardrails honoured throughout:** never modify the Rakhi customizer (parallel files only; the one shared file — the cart drawer — is edited behind a jewellery-only gate so Rakhi's behaviour is byte-for-byte unchanged). Never touch the live theme — all work on a **duplicate**. All prices Shopify-authoritative (real variant IDs at `/cart/add.js`). No placeholder/fake artwork as final previews. No claim of an Admin-persisted image unless an image pipeline is actually built.

---

## A. Final technical architecture

### A.1 Shape of the system
A single isolated, block-driven section renders a **3-category** customizer. One category is active at a time; switching category swaps the active config (chains, lengths, variant map, preview stage, asset layers) with no reload.

```
page.custom-jewellery.json
  └─ section: custom-jewellery-builder  (.sj-scope, isolated)
       ├─ reads Theme-Editor blocks → serialises ONE JSON config blob (per section.id)
       │    blocks: category, chain, length, font, (optional) addon, hero_slide
       ├─ snippets: category / name / font / chain / length / live-preview /
       │            price-summary / final-review
       ├─ assets: silverocean-jewellery.css  +  silverocean-jewellery.js  +  4 fonts
       └─ also serves a read-only PREVIEW MODE (?sj_preview=1 + params) for reconstruction
```

### A.2 Data flow (mirrors the proven Rakhi pattern)
1. **Liquid** loops over blocks and emits `<script type="application/json" data-sj-config-data="{sid}">` containing: categories, each category's chains (id, label, image, variant-option value), lengths (id, label, option value), the **full variant map** (`{chainValue|lengthValue → {variantId, price, available}}`), fonts (id, label, css family, file), preview anchor config, and copy strings.
2. **JS** reads the blob, holds one `state` object `{category, chainId, lengthId, fontId, name}`, and on every change calls `render()` → updates the composite preview, resolves the **real variant** for the chain×length pair, updates price + availability, and re-styles selections.
3. **Add to Cart / Review** read the *same* `state` → no divergence possible between what is shown and what is ordered (see §D.2).
4. **Checkout** uses Shopify's variant price for the resolved variant ID — the JS price is display-only.

### A.3 Isolation
- New scope class **`.sj-scope`** + dedicated `silverocean-jewellery.css` / `.js` (nothing shared with `.rk-scope`).
- Own asset-loader snippet `jewellery-assets.liquid` (dedup-guarded, like `raksha-assets.liquid`).
- Reuses *patterns* from Rakhi (state/render loop, `scaledSize`, name sanitisation, multi-line `/cart/add.js`, ₹0/availability guard, keyboard a11y) by re-implementing them in the new files — **not** by importing Rakhi's files.

---

## B. Shopify product & variant configuration matrix

**Three products, each a 2-option matrix (Chain × Length/Size).** Name, font and design are customization → line-item properties, never variants. ~12–16 variants/product — far within all limits; Basic plan is fine.

> Chain names, exact lengths and **all prices below are proposed placeholders** — Silver Ocean must confirm the real chain SKUs, length options and the price of every cell (§H). Prices in INR, made-to-order (variants set to *continue selling / don't track inventory*).

### B.1 Custom Name Necklace — handle `custom-name-necklace`
- **Option 1 · Chain:** Cable · Rope · Box · Figaro *(pick the real 3–4)*
- **Option 2 · Length:** 16" · 18" · 20"

| Chain \ Length | 16" | 18" | 20" |
|---|---|---|---|
| Cable | ₹_ | ₹_ | ₹_ |
| Rope | ₹_ | ₹_ | ₹_ |
| Box | ₹_ | ₹_ | ₹_ |
| Figaro | ₹_ | ₹_ | ₹_ |

### B.2 Custom Name Mangalsutra — handle `custom-name-mangalsutra`
- **Option 1 · Chain:** Single-line · Double-line · Traditional *(real 3–4)*
- **Option 2 · Length:** 18" · 20" · 24"
- Black beads represented **in the chain asset itself** (see §C/§D) — not a variant.

| Chain \ Length | 18" | 20" | 24" |
|---|---|---|---|
| Single-line | ₹_ | ₹_ | ₹_ |
| Double-line | ₹_ | ₹_ | ₹_ |
| Traditional | ₹_ | ₹_ | ₹_ |

### B.3 Custom Name Bracelet — handle `custom-name-bracelet`
- **Option 1 · Chain:** Cable · Rope · Figaro *(real 3–4)*
- **Option 2 · Size:** S (6.5") · M (7") · L (7.5")

| Chain \ Size | S 6.5" | M 7" | L 7.5" |
|---|---|---|---|
| Cable | ₹_ | ₹_ | ₹_ |
| Rope | ₹_ | ₹_ | ₹_ |
| Figaro | ₹_ | ₹_ | ₹_ |

### B.4 Variant rules
- Every live cell = a real variant with its own price. Unavailable cells → either not created or set unavailable; the JS disables them and blocks Add to Cart (reuse the Rakhi ₹0 guard, extended to per-variant availability).
- The section resolves each cell's **variant ID** server-side (Liquid) into the config blob, so the client never computes price and always posts a valid `id`.
- Optional paid surcharges (premium gift box, etc.) stay as the Rakhi-style **separate add-on product lines**, not extra variant options.

---

## C. Font & jewellery asset checklist

### C.1 Four-font architecture — decision: **self-hosted licensed fonts**
Reason: the brief asks for "actual font files" and licensing certainty; self-hosting also removes the Google `@import` render-blocking dependency.

- 4 roles (proposed, matching the aesthetic already approved for Rakhi): **Classic Serif**, **Modern Serif**, **Elegant Script**, **Minimal Sans**.
- Each font is a **block** in the Theme Editor: `{ label, font_file (asset), css_family (fallback stack), is_script }` — so fonts can be swapped/relabelled without code.
- Delivered as **`.woff2`** (primary) in `assets/`, Latin-subset, `font-display:swap`, declared via scoped `@font-face` in `silverocean-jewellery.css`. Provide a `.woff` fallback only if legacy support is required.
- **Fallback if Silver Ocean cannot license 4 fonts:** reuse the existing Google-Fonts stack from Rakhi (Cormorant Garamond / Playfair Display / Great Vibes / Jost). Functionally equivalent; documented as a second option, not the default.

**Required from Silver Ocean:** 4 licensed font files (`.woff2`) + confirmation they cover the English character set, **or** written approval to use the Google-Fonts stack.

### C.2 Jewellery image assets — delivered via **Shopify Files + image-picker blocks** (not `assets/` subfolders)
> Shopify's `assets/` directory is flat. The Rakhi reference already serves product images from **Files** (`shopify://shop_images/…`) chosen in `image_picker` block settings. We follow that: chains/bases are block images, swappable in the Theme Editor, CDN-served, retina-friendly.

Per category, **transparent PNG (PNG-24 + alpha)**, colour/lighting consistent across a category, trimmed to consistent padding so layers align, ~2× display size (≈1000–1400px long edge), each compressed ≤~300 KB. Suggested upload names (for the team's own order; Files is flat too):

**Necklace**
- `sj-necklace-base.png` — pendant/name-plate base (if the design shows a plate)
- `sj-necklace-chain-01..04.png` — one per chain, transparent
- Name-position reference image/spec (where the name sits + max width)

**Mangalsutra**
- `sj-mangalsutra-chain-01..03.png` — each **with black beads accurately rendered in the asset**
- `sj-mangalsutra-base.png` — pendant/name base
- Name-position reference

**Bracelet**
- `sj-bracelet-base.png` — name-plate base
- `sj-bracelet-chain-01..03.png` — transparent
- Size/position reference

**Fonts (in `assets/`):** `sj-font-01.woff2` … `sj-font-04.woff2` (+ optional `.woff`).

**Rule:** no stock/generic jewellery images as final previews. If any asset is missing at build time, the customizer is not shipped for that category until the real asset is supplied.

---

## D. Preview rendering & persistence design

### D.1 Realistic preview — layered composite "stage"
- A fixed-aspect **stage** per category (necklace portrait, bracelet/mangalsutra landscape as appropriate), responsive via `aspect-ratio` + `clamp()`.
- **Layers (z-order):** (1) optional base/pendant PNG → (2) selected **chain PNG** (swapped on chain change) → (3) **name** as live text, absolutely positioned.
- **Name layer:** `font-family` from the selected font; size from a reused `scaledSize()` (length-aware) × a per-category base size; colour = silver tone; anchored by **percent-based position + max-width** from a per-category **anchor config** in the section JSON (`name_x%`, `name_y%`, `name_max_w%`, `name_base_px`). This keeps the name correctly placed and prevents overlap/overflow across fonts and long names.
- **Mangalsutra beads:** represented **within the chain asset** (reliable, accurate) for v1. A dynamic bead-row layer is a Phase-3 option only if bead count must change with length.
- **Instant updates** on name/font/chain/(category) change. Runs client-side as DOM layers (no canvas on keystroke) → sharp text, cheap re-render, fully responsive.

### D.2 Preview consistency across customizer → review → cart → order
- **One state object** drives the preview, the price, the review screen and the cart payload — they cannot diverge.
- **Configuration ID** minted per customized item: `SJ-<CAT>-<base36 time><rand>` (CAT = `NL`/`MS`/`BR`), e.g. `SJ-NL-lм3x9a2f`. Stored on the line and reused as the bundle token grouping any add-on lines.
- **Revalidation before submit:** confirm category/chain/length resolve to a **valid, available variant**, name is non-empty and sanitised; only then build `/cart/add.js` from the same state. Empty/invalid configs are rejected (Add to Cart stays disabled).
- **Deterministic reconstruction:** the exact design is re-renderable anywhere from the saved properties via **Preview Mode** (§D.3) — same renderer, same assets, same output.

### D.3 Admin preview persistence — **decision**
- **Theme-only is sufficient to meet the brief's requirement** ("Silver Ocean receives every required manufacturing detail"):
  - All textual config (category, name, font, chain, length) is saved as line-item properties → visible on the order in Admin with no app.
  - A **Preview Reference URL** is saved on the line: a deep link into the customizer's **Preview Mode** (`/pages/custom-jewellery?sj_preview=1&cat=…&chain=…&len=…&font=…&name=…&cfg=SJ-…`). The section detects `sj_preview=1` and renders only the read-only composite — **deterministically reproducing the exact design** the customer saw. Staff click/copy it from the order.
- **An image file stored in Admin is NOT achievable theme-only and is NOT required for launch.** We will **not** claim image persistence unless the optional pipeline below is built. Do **not** store base64 in properties.
- **Optional Phase 3 (only if Silver Ocean wants a thumbnail visible directly in Admin):** client generates a PNG (`html2canvas`/canvas) → uploads via a tiny serverless function using the **Shopify Files API (staged upload, authenticated)** → the returned CDN URL is stored as a property/metafield. This is a small app/backend, not theme code, and is scoped separately.

**Net:** launch theme-only (reconstruction link). Treat the stored thumbnail as an optional, clearly-scoped add-on.

---

## E. Cart & order integration design

### E.1 Line-item properties (per customized line)
**Customer-visible (no underscore — shown in cart & checkout & Admin):**
`Category`, `Name`, `Font`, `Chain`, `Length` (or `Size`), `Configuration ID`.

**Admin-only (underscore-prefixed — hidden from customer, visible in Admin):**
`_font_id`, `_chain_id`, `_variant_id`, `_sj_bundle` (= Configuration ID, groups add-on lines), `_preview_url`, `_sj_category` (jewellery marker — see E.3).

- Each customized item is its own cart line with its own Configuration ID → **separate customization data per line is preserved** even for multiple customized items in one cart.
- Variant ID is implicit in the line `id`; `_variant_id` echoes it for the manufacturing team.

### E.2 Add to Cart
- `POST /cart/add.js` with `items[]` (base jewellery line + any add-on lines sharing `_sj_bundle`), exactly the Rakhi mechanism. On success: refresh header count, open the cart drawer. Full error/busy handling reused.

### E.3 Cart drawer — gated enhancement (the one shared file)
`snippets/so-cart-drawer.liquid` `renderItem()` is extended to, **only when a line has the `_sj_category` marker**:
1. render a small **spec list** from the visible properties (Name, Font, Chain, Length); and
2. show a **"View your design"** link to `_preview_url` (opens the exact reconstruction).

- Gating on `_sj_category` means **Rakhi and all other products render exactly as today** — no visual or behavioural change to the existing customizer. This satisfies "never modify the Rakhi customizer" even within a shared file.
- `_`-prefixed properties are never displayed.
- A **live mini-composite** thumbnail inside the drawer is a Phase-3 nice-to-have (needs chain images + fonts loaded in drawer context); v1 uses the spec list + reconstruction link, which is reliable and light.
- **Regression test Rakhi** after this edit (acceptance criterion in §G).

### E.4 Admin order management
Opening an order shows, per line: Category, Name, Font, Chain, Length, Configuration ID (visible) + `_font_id/_chain_id/_variant_id/_preview_url` (Admin). The team clicks `_preview_url` to see the exact design. No post-order WhatsApp needed for standard orders.

---

## F. Exact implementation file structure

> All new files are parallel to Rakhi. Only `so-cart-drawer.liquid` is modified (gated). Built and tested on a **duplicate** of live theme `189958095100`.

```
sections/
  custom-jewellery-builder.liquid        NEW  main section + schema (category/chain/length/font/addon blocks) + preview-mode
snippets/
  jewellery-assets.liquid                NEW  loads CSS + JS + @font-face, dedup-guarded
  jewellery-category-selector.liquid     NEW
  jewellery-name-input.liquid            NEW
  jewellery-font-selector.liquid         NEW
  jewellery-chain-selector.liquid        NEW
  jewellery-length-selector.liquid       NEW
  jewellery-live-preview.liquid          NEW  the composite stage (shared by builder + review + preview-mode)
  jewellery-price-summary.liquid         NEW
  jewellery-final-review.liquid          NEW  large preview + all selections + price + timeline + Edit / Confirm&Add
  so-cart-drawer.liquid                  MODIFIED (gated on _sj_category only)
assets/
  silverocean-jewellery.css              NEW  .sj-scope design system + @font-face
  silverocean-jewellery.js               NEW  engine (state/render/variant-resolve/validate/add-to-cart/preview-mode)
  sj-font-01.woff2 … sj-font-04.woff2    NEW  (+ optional .woff)
templates/
  page.custom-jewellery.json             NEW  binds the section + How-it-works / timeline / FAQ / why / final-cta (reuse raksha-* section types)
```
**Images:** uploaded to **Content → Files**, selected via `image_picker` block settings (`shopify://shop_images/…`). **Optional backend (Phase 3 only):** a single serverless function (e.g. Cloudflare Worker / Vercel) using the Shopify Files API for thumbnail persistence — separate repo/scope, not in the theme.

**Products (Admin):** `custom-name-necklace`, `custom-name-mangalsutra`, `custom-name-bracelet` with the §B matrices.

---

## G. Development milestones & testing acceptance criteria

| # | Milestone | Done when (acceptance) |
|---|---|---|
| M0 | **Duplicate live theme**; confirm assets + prices received | Dev theme exists; live untouched; §H items supplied |
| M1 | **Create 3 products + variant matrix** | Every chain×length is a real variant with a confirmed price; made-to-order inventory; variant IDs resolve in Liquid |
| M2 | **Scaffold isolated files + block schema + config blob** | `.sj-scope` renders; blocks editable in Theme Editor; JSON blob includes full variant map; zero `.rk-scope` leakage |
| M3 | **Selectors + state + validation** | Category/chain/length/font/name update state; invalid/unavailable combos disable Add to Cart; name sanitised + length-capped |
| M4 | **Composite preview (all 3 categories, real assets)** | Base+chain+name layers correct & responsive; mangalsutra beads shown accurately; long/short names don't overflow; instant updates |
| M5 | **Variant-matrix pricing** | Displayed price = resolved variant price for every cell; no client-side price reaches checkout |
| M6 | **Mandatory final-review step** | Large preview + Category/Name/Font/Chain/Length + price + "4–5 business days (courier separate)"; Edit returns to config; Confirm adds the exact reviewed config |
| M7 | **Add to Cart + gated cart drawer + Preview Mode** | Properties saved (visible + `_` Admin); multiple customized lines stay separate; drawer shows spec + "View your design"; **Rakhi cart unchanged**; `?sj_preview=1` reconstructs the exact design |
| M8 | **Manufacturing/courier copy everywhere + full QA** | Consistent "4–5 business days, courier separate" on customizer/review/cart/product info; test matrix passes |

### G.1 Test matrix (acceptance for M8)
3 categories × 4 fonts × each chain × each valid length; names short/long/empty/invalid-char; font/chain/length/category switches; price correctness per variant; unavailable-combo rejection; Add-to-Cart; cart spec + preview link; **multiple customized items isolated**; mobile + desktop; checkout price integrity; Admin order completeness + working preview link; **Rakhi regression (cart drawer + pages)**; Lighthouse mobile pass (lazy-loaded chain images, deferred JS).

### G.2 Non-functional acceptance
Mobile-first (preview top, step-by-step controls below; desktop sticky preview left); premium Silver Ocean branding (navy `#0a1f44`, gold `#c9a227`, ivory `#f3f1ec`, white; IvyMode/serif display); escaped interpolation in preview; no layout shift on font load (`font-display:swap`).

---

## H. Decisions & assets still required from Silver Ocean (BLOCKERS)

1. **Chains per category** — confirm the real 3–4 chain designs for necklace, mangalsutra, bracelet (names + which make the cut).
2. **Transparent PNG assets** — each chain + base/pendant/name-plate per category, to spec in §C.2; mangalsutra chains **with black beads rendered in-asset**.
3. **Length/size options** — exact inch values per category.
4. **Full price grid** — INR price for **every** chain×length cell (§B).
5. **Fonts** — 4 licensed `.woff2` files (English charset) **or** written approval to use the existing Google-Fonts stack.
6. **Manufacturing/courier copy** — sign off exact wording ("4–5 business days" + courier-separate line).
7. **Route** — new page `/pages/custom-jewellery`, or replace the existing `/pages/design-your-own` atelier form? (Recommend a new page; decide the fate of the old form.)
8. **Length visual behaviour** — v1 treats length as spec-only (priced + recorded, preview unchanged). Approve, or request length-varying chain imagery (adds per-length assets).
9. **Shared cart-drawer edit** — approve the gated change to `so-cart-drawer.liquid` (Rakhi unaffected).
10. **Admin thumbnail** — launch with the theme-only reconstruction link (recommended), or also scope the optional Phase-3 image pipeline (small backend + Files API)?

---

### Scope decisions locked in this blueprint
- Chain/base images via **Files + image-picker blocks** (not `assets/` subfolders).
- **Self-hosted fonts** default; Google-Fonts fallback documented.
- **Theme-only Admin persistence** via reconstruction link for launch; stored image is optional Phase 3.
- Cart-drawer enhancement **gated to jewellery lines** so Rakhi is untouched.
- Length is **spec-only** in the preview for v1.

**This phase is planning only. No code or theme files will be written until Silver Ocean approves this blueprint and supplies the §H blockers.**
