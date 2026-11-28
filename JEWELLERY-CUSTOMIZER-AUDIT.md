# Silver Ocean — Personalised Jewellery Customizer
## Phase 1 Technical Audit & Architecture Report

**Prepared by:** Claude Code (senior Shopify/Liquid + frontend + e‑commerce systems engineer role)
**Date:** 28 November 2026
**Status:** AUDIT ONLY — no files written to the theme, no changes to the live store, Rakhi customizer untouched.
**Store:** SILVER OCEAN · silverocean.co.in · Shopify **Basic** plan · currency **INR** · timezone IST · India.

---

## 0. Headline findings (read this first)

1. **The git repo is empty.** `hemanshu4so/raksha-2026` has no commits on any branch and nothing on the remote. The real theme and the Rakhi customizer live **on the Shopify store**, not in this repo. All audit work below was done by reading the theme directly over the Shopify connection.

2. **The live theme is `gid://shopify/OnlineStoreTheme/189958095100`** — named *"PREVIEW — Partial COD + Prepaid 5% messaging"* (role `MAIN`). There are ~20 themes on the store; development must happen on a **duplicate**, never on this live theme.

3. **A strong, reusable reference implementation exists** — the Rakhi configurator. It is well-isolated, block-driven, and production-grade. ~70% of its architecture is directly reusable.

4. **Three requirements in the brief do NOT exist in the Rakhi reference** and are genuinely new work:
   - **Chain × Length combination pricing via real Shopify variants** (Rakhi uses a flat base price + flat add-on products — no variant matrix at all).
   - **A mandatory final design-review step** (Rakhi goes straight from configurator to Add to Cart).
   - **A configured preview shown in the cart** (the cart drawer today shows only the default product image and variant options — it does not render line-item properties).

5. **The existing `/pages/design-your-own` page is NOT a customizer.** It is an "atelier" lead-capture form (upload a sketch → WhatsApp consultation → manual quote). It is exactly the manual flow this project is meant to replace.

6. **Shopify variant limits are a non-issue.** 3–4 chains × 3–5 lengths = ~12–20 variants per product, far under even the legacy 100-variant / 3-option cap, let alone the current 2,048-variant limit. The Basic plan does not constrain this design.

7. **Honest limitation:** a browser-rendered preview image does **not** automatically appear in Shopify Admin. The reliable theme-only answer is *deterministic reconstruction from saved config data*, not storing a generated image. A persistent preview thumbnail in Admin requires an app/backend or the Files API. (Details in §E.)

---

## A. Existing Rakhi Customizer architecture (TASK 1)

### A.1 Exact files

| Purpose | Path | Size | Notes |
|---|---|---|---|
| Main section (markup + schema + data serialisation) | `sections/rakhi-configurator.liquid` | 346 lines | Fully block-driven; emits a `<script type="application/json">` config blob for the JS. |
| Customization engine | `assets/silverocean-rakhi-configurator.js` | 227 lines | Self-contained IIFE, one instance per `[data-rk-config]`. Preview, pricing, add-to-cart. |
| Shared Raksha CSS (design system) | `assets/silverocean-raksha.css` | 174 lines | Everything scoped under `.rk-scope`. Tokens, responsive grid, sticky preview. |
| Asset loader snippet | `snippets/raksha-assets.liquid` | — | Injects the CSS + a shared `silverocean-raksha.js`. |
| Page binding | `templates/page.personalised-rakhi.json` | 663 lines | Wires the section + blocks + the How‑it‑works / FAQ / delivery sections. |
| Supporting landing sections | `sections/raksha-*.liquid` (hero, steps, faq, why, care, final‑cta, etc.) | — | Used by the landing page, reusable patterns for the new page scaffold. |

**Base product & pricing data (live Shopify):**
- Base product: **"Personalised Rakhi"** · handle `personalised-rakhi` · `gid://shopify/Product/9375197102332` · **ACTIVE** · price **₹1,499** · **single variant** ("Default Title") — no option dimensions.
- Add-on products (each a separate ACTIVE product, single variant, added as its own cart line):
  - Deep Colour Engraving (Rakhi Add-on) — ₹300 — `9375197135100`
  - Premium Gift Box (Rakhi Add-on) — ₹250 — `9375197167868`
  - Greeting Card (Rakhi Add-on) — ₹50 — `9375197200636`
  - Gift Message (Rakhi Add-on) — ₹99 — `9375197233404`

### A.2 How it is wired

- The section loops over Theme-Editor **blocks** of types `design`, `font`, `thread`, `engraving`, `colour`, `addon`, `hero_slide` and serialises them into one JSON blob keyed by `section.id`.
- The JS reads that blob, holds a `state` object, and re-renders the preview + price on every change. **No options are hard-coded in JS** — new designs/fonts/threads/add-ons are added from the Theme Editor with zero code changes. This is the single most valuable pattern to reuse.
- **Line-item properties** written on the base line: `Design`, `Name`, `Font`, `Thread Design`, `Engraving`, `Engraving Colour` (or `Design Type` for cut-out), `Packaging`, and a hidden `_rakhi_bundle` token. Add-on lines carry `_rakhi_bundle`, `Add-on for`, `Option`.

---

## B. Reusable code — what is safe to reuse (TASK 1 / 10B)

**Reuse directly (adapt, don't copy the Rakhi files — build parallel files):**
- ✅ The **block-driven config → JSON → JS** pattern (the backbone of the whole system).
- ✅ The **isolated-scope** convention (`.rk-scope` + dedicated CSS/JS) → create a new scope, e.g. `.sj-scope`, with `silverocean-jewellery.css/js`.
- ✅ The **state + `render()` + `markList()` selection-styling** loop.
- ✅ The **`scaledSize()`** name-length → font-size logic (prevents long names overflowing).
- ✅ The **name input sanitisation** (`/[^a-zA-Z0-9 ]/g` + `maxlength`) and char counter.
- ✅ The **multi-line `/cart/add.js`** add-to-cart with a bundle token grouping base + add-on lines, cart-count refresh, and drawer open.
- ✅ The **keyboard a11y** layer (`role=button`, `tabindex`, Enter/Space) and `:focus-visible` styles.
- ✅ The **₹0 guard** (disable Add to Cart + placeholder until a valid base variant resolves) — reuse as a per-variant guard for the jewellery matrix.
- ✅ The **sticky desktop preview + mobile sticky total** responsive pattern.

**Reuse with modification:**
- ⚠️ The **preview renderer** is pure layered HTML/CSS with only two render styles (`engraved` plate, `cutout` text). It draws threads as CSS gradients, not from chain photos. For jewellery you must add a **real-image composite layer** (base/chain transparent PNG + absolutely-positioned name overlay). The *text* half of the renderer is reusable; the *chain* half must be rebuilt around real assets.
- ⚠️ The **pricing model** (flat base + flat add-ons) must be replaced by a **variant-matrix** pricing model (see §D).

**Do NOT reuse / do NOT touch:**
- ❌ Do not edit `sections/rakhi-configurator.liquid`, `assets/silverocean-rakhi-configurator.js`, `assets/silverocean-raksha.css`, `templates/page.personalised-rakhi.json`, or `snippets/raksha-assets.liquid`. Build **parallel** files.
- ⚠️ **`snippets/so-cart-drawer.liquid` is SHARED** (used store-wide). It will need a change to render line-item properties (§C) — that change touches Rakhi's cart display too. Treat it as the one unavoidable shared-file edit and test Rakhi after any change.

---

## C. Live preview architecture + cart integration (TASK 2 / 3)

### C.1 How the current preview works
- **Technique:** HTML + CSS only. **No SVG, no Canvas, no transparent-PNG product overlay.** The "plate", "cut-out" and "thread" are CSS gradients/shapes; the name is a `<span>` with a live `font-family` and a length-scaled `font-size`.
- **Reactivity:** every selector click / keystroke updates `state` and calls `render()`, which toggles the engraved vs cut-out preview, sets the name text/casing/font/colour, recolours thread segments, updates captions, step numbers, selection styling, and the price breakdown.
- **Fonts:** loaded via Google Fonts `@import` (Cormorant Garamond, Playfair Display, Great Vibes, Dancing Script, Jost) plus one local `@font-face` `IvyModeRK` from `assets/IvyMode-Regular.ttf`. The four selectable fonts are **CSS web fonts**, not bundled `.woff2` files.
- **Responsiveness:** `.rk-cfg-grid` is a 2-col grid ≥1001px (sticky preview left, steps right); it collapses to single column below, hides the desktop CTA, and shows a mobile sticky total bar.

**Reusable for jewellery:** the text rendering, font swapping, length scaling, caption logic, and the responsive sticky layout. **Must be added:** a realistic composite that layers the actual chain/base jewellery PNG under/over the rendered name with correct position & scale per category.

### C.2 Cart integration — what works and what doesn't
- **Add-to-cart:** `POST /cart/add.js` with an `items[]` array (base + add-on lines), each with `properties`. Robust: handles non-OK responses, network errors, busy-lock, label states. **Multiple customized items are supported** (each add is a fresh bundle token), and it is compatible with the custom cart drawer (it opens it after adding).
- **Line-item properties are saved correctly** and therefore **already appear in Shopify Admin** on the order. (Non-underscore properties show on the order; `_`-prefixed ones are hidden from customer displays but still visible in Admin.)
- **GAP — cart display:** `snippets/so-cart-drawer.liquid` renders items client-side from `/cart.js`. Its `renderItem()` (around lines 140–160) uses `item.image` (default product image, resized to 160×160), `item.product_title`, `item.options_with_values`, and quantity — **it never reads `item.properties`.** So the customer's name/font/chain/length are invisible in the drawer, and the image is the generic product photo. This is precisely the "cart hides customization" problem in the brief.

**Can the Rakhi cart logic safely support three jewellery categories?** Yes — the `/cart/add.js` multi-line + bundle-token mechanism scales to three categories unchanged. The two things that must be *added* for jewellery are (a) a real **variant id per chain×length** in the base line (not just a flat base product), and (b) **cart-drawer rendering of properties** (and ideally a reconstructed preview).

---

## D. Shopify product & variant / pricing strategy (TASK 4 / 11 / 12)

### D.1 The requirement
`Selected Chain + Selected Length = actual Shopify variant price`. This is a clean **2-option variant matrix** per product:
- **Option 1: Chain** (3–4 values)
- **Option 2: Length/Size** (category-appropriate values)

Name, font, and design/render style are **customization, not price drivers** → they stay as **line-item properties**, never variants. That keeps the matrix to 2 options.

### D.2 Recommended product structure (create 3 products)
| Product | Handle (suggested) | Option 1 (Chain) | Option 2 (Length/Size) | Est. variants |
|---|---|---|---|---|
| Custom Name Necklace | `custom-name-necklace` | 3–4 chains | 16" / 18" / 20" (+ as needed) | 9–16 |
| Custom Name Mangalsutra | `custom-name-mangalsutra` | 3–4 mangalsutra chains | available lengths | 9–16 |
| Custom Name Bracelet | `custom-name-bracelet` | 3–4 chains | S / M / L or 6.5"–8" | 9–16 |

- Each **chain×length = a real variant with its own price** → Shopify checkout always receives the correct, server-authoritative price. No client-side price math reaches checkout.
- **Invalid/unavailable combinations:** set unavailable variants to unavailable (or do not create them) and have the JS disable/deny them and refuse Add to Cart — mirroring the existing ₹0 guard.
- **Variant limits:** ~12–20 variants/product is comfortably within all plan limits. **Not a concern on Basic.**
- **Inventory:** made-to-order → set variants to "continue selling when out of stock" (or don't track inventory), matching the Rakhi base product (which shows inventory 0 but sells).
- **Optional surcharges** (e.g. a premium font, gift box) can continue to use the proven **add-on-product-as-separate-line** pattern, so they don't multiply the variant matrix.

### D.3 Required line-item properties per order item (TASK 12)
Write on the base (jewellery) line:
- `Category` · `Name` · `Font` · `Font ID` · `Chain` · `Chain ID` · `Length`/`Size` · `Configuration ID` (public) · a hidden `_config_id` bundle token · `Preview Reference` (URL — see §E). The **Variant ID** is implicit in the line's `id`; optionally echo it as a property for the manufacturing team's convenience.

This directly satisfies TASK 13 (Admin order visibility): the Silver Ocean team sees category, name, font, chain, size and a preview link on every line, and separate customized items keep separate properties because each is its own line with its own bundle token.

---

## E. Preview engine strategy & preview persistence (TASK 2 / 5 / 10E)

### E.1 Realistic preview (customization + review)
Build a **layered composite** per category:
1. Base jewellery image (transparent PNG).
2. Selected **chain** image (transparent PNG) — swapped on selection.
3. Rendered **name** as live text (selected font, length-scaled, correctly positioned per category — e.g. pendant centre for necklace, name-plate for bracelet, with black-bead representation for mangalsutra).
4. Length changes adjust chain imagery/scale where it affects the visual.

Use absolutely-positioned layers in a fixed-aspect stage; keep the Rakhi text-scaling and font-swap logic. This runs instantly client-side and is fully responsive.

### E.2 Preview consistency + config identity (TASK 10 preview consistency)
- Generate one **Configuration ID** per customized item (reuse the Rakhi `RK-<base36>` pattern → e.g. `NL-…`, `MS-…`, `BR-…`).
- Before submitting to cart, **revalidate** the full configuration (valid variant for chain×length, non-empty name, valid characters) and only then build the `/cart/add.js` payload from the *same* state object that drew the preview — so the preview and the order can never silently diverge.

### E.3 Making the exact preview available in Admin — the honest answer
A preview exists in four places; achievability differs:
1. **During customization** — ✅ trivial (live DOM).
2. **Final review** — ✅ same renderer, larger stage.
3. **In the cart** — ✅ achievable **theme-only** by (a) extending `so-cart-drawer.liquid` to render properties, and (b) **reconstructing** the preview from the saved config via the same renderer, or showing a `Preview Reference` link.
4. **In Shopify Admin after checkout** — ⚠️ **a browser-rendered image does not automatically reach Admin.** Two reliable options:
   - **Recommended (theme-only):** store a **`Preview Reference` URL** = a deep link to a dedicated preview route (e.g. a page/section that reads the Configuration ID + properties and **deterministically re-renders the exact design**). The team clicks it from the order. No image hosting, no app, fully reliable.
   - **If a persistent image thumbnail in Admin is mandatory:** generate the image client-side (e.g. `html2canvas`/canvas) and upload it to a host to get a URL stored in the property. This requires an **app/backend or the Shopify Files API (staged upload, needs auth)** — it is **not** pure theme work. **Do not store base64 images in line-item properties** (bloats orders, hits length limits) — confirmed in the brief and correct.

**Bottom line:** categories 1–3 are theme-only and reliable; a *clickable reconstructed preview* in Admin is theme-only; a *stored image* in Admin needs an app/Files API. Recommend shipping the reconstruction approach first and treating the hosted image as an optional later enhancement.

---

## F. Order integration — how details reach Admin (TASK 13)
- All customization is saved as **line-item properties** on each line → visible on the order in Admin with no app. ✅
- Separate customized items retain separate configs because each is its own line + bundle token. ✅
- Add the `Preview Reference` link so the team can view the exact design. ✅
- Eliminates the post-order WhatsApp step for standard orders. ✅

---

## G. Missing assets — checklist (TASK 7)
Create `assets/customizer/{necklace,mangalsutra,bracelet}/` and `assets/fonts/` (Shopify stores assets flat, so prefix filenames, e.g. `sj-necklace-chain-01.png`). **Final previews must use real Silver Ocean product imagery / approved mockups — not generic illustrations. If assets are missing, request them; do not invent product visuals.**

**Necklace:** 3–4 chain PNGs (transparent), pendant/name-plate base, name-position & scale reference.
**Mangalsutra:** 3–4 mangalsutra chain PNGs (transparent), **black-bead asset(s)** accurately represented, pendant/name base, position reference.
**Bracelet:** 3–4 bracelet chain PNGs (transparent), name-plate base, bracelet size references.
**Fonts:** 4 font files — either confirm the Google-Fonts approach is acceptable (as Rakhi does) **or** supply 4 licensed `.woff2` files for `assets/fonts/`. The brief asks for "actual font files"; web-font `@import` is functionally equivalent but self-hosted `.woff2` gives licensing certainty and offline reliability.

**Spec for all images:** transparent PNG (PNG‑24 + alpha), consistent aspect ratio per category, ~2× the display size for retina (e.g. ~1000–1200px on the long edge), colour-matched lighting across chains in a category, trimmed/consistent padding so layers align, each ≤~300 KB (compress). Naming: `sj-<category>-<element>-<nn>.png`.

---

## H. Risks & limitations (TASK 8 / 10H)
- **Admin preview image** needs an app/Files API (see §E) — the only requirement not fully satisfiable theme-only.
- **Shared cart drawer edit** (`so-cart-drawer.liquid`) is the one change that affects Rakhi; must be regression-tested.
- **Variant↔UI drift:** the chain/length UI must map 1:1 to real variant IDs; a missing/renamed variant must disable Add to Cart (reuse the ₹0 guard).
- **Theme is heavily customized (not Dawn).** It uses IvyMode/icomoon, `vendor.css`, a custom `product-template.liquid`, and a custom cart drawer. Build isolated (`.sj-scope` + own JS/CSS) exactly as Rakhi did; do not assume Dawn section/snippet conventions.
- **~20 themes exist.** Work on a **duplicate of the live theme**, preview, publish only after approval. Never edit `189958095100` directly.
- **Security/validation:** keep name sanitisation + maxlength; escape all interpolated values in the preview (Rakhi's `esc()`); never trust client price — rely on variant price at `/cart/add.js`; reject invalid variant combos server-authoritatively.
- **Performance:** lazy-load chain images, preload only the selected one, defer JS (as Rakhi does), compress PNGs; avoid canvas on every keystroke (DOM text overlay is cheaper and sharper).
- **The current `page.design-your-own` AI-block form** overlaps in intent; decide whether the new customizer replaces that page or lives at a new route (e.g. `/pages/custom-jewellery`).

---

## I. Development roadmap (TASK 10I)
1. **Approve asset list (§G) + font decision** and get real product PNGs. *(blocker for realistic preview)*
2. **Create the 3 products** with Chain × Length variants + prices; set made-to-order inventory. *(Admin)*
3. **Scaffold isolated files:** `sections/custom-jewellery-builder.liquid`, `assets/silverocean-jewellery.{css,js}`, `snippets/jewellery-assets.liquid`, plus optional per-step snippets; a `templates/page.custom-jewellery.json`. Mirror the Rakhi block-driven config pattern (category, chain, font, length blocks).
4. **Build the composite preview renderer** (base + chain PNG + name overlay) per category; port text-scaling/font-swap.
5. **Wire variant-matrix pricing** (chain×length → variant id/price) with the ₹0/invalid guard.
6. **Add the mandatory final-review step** (large preview + all selections + price + manufacturing timeline + Edit / Confirm&Add).
7. **Extend the cart drawer** to render line-item properties + reconstructed preview/`Preview Reference`; regression-test Rakhi.
8. **Add-to-cart** with full property set + Configuration ID; revalidate before submit.
9. **Manufacturing-timeline messaging** (4–5 business days + courier separate) on customizer, review, cart, and product info — consistent wording.
10. **(Optional) hosted Admin preview image** via app/Files API.
11. **Test matrix (§ below), mobile+desktop, checkout, Admin.**
12. **Review → publish** the duplicate theme after approval.

---

## J. Estimated complexity (TASK 10J)
| Task | Complexity |
|---|---|
| Create 3 products + variant matrix | **Easy** |
| Isolated file scaffold + block-driven config | **Easy–Medium** (pattern proven in Rakhi) |
| Category/chain/font/length selector UI + state | **Medium** |
| Variant-matrix pricing + invalid-combo guard | **Medium** |
| Realistic composite preview (real PNGs, 3 categories, mangalsutra beads) | **Complex** (asset-dependent) |
| Mandatory final-review step | **Medium** |
| Cart-drawer preview + property rendering (shared file) | **Medium** |
| Line-item properties → Admin visibility | **Easy** |
| Preview reconstruction route (Config ID) | **Medium** |
| Persistent preview image in Admin | **Complex** (needs app/Files API) |
| Manufacturing-timeline messaging | **Easy** |

## J.1 Test matrix (TASK 9)
3 categories × 4 fonts × 3–4 chains × valid lengths; names: short / long / empty / invalid chars; font/chain/length/category changes; price updates; add-to-cart; cart preview + properties; multiple customized items in one cart; mobile + desktop; checkout price integrity; Admin order detail completeness; **Rakhi regression** after the shared cart-drawer edit.

---

## K. Final recommendation (TASK 10K)
Build the jewellery customizer as an **isolated parallel system** that copies the Rakhi configurator's proven architecture (block-driven config, scoped CSS/JS, multi-line Ajax cart, line-item properties, a11y + ₹0 guard) while adding the three genuinely new pieces: a **chain×length variant-matrix** for real Shopify pricing, a **real-image composite preview** with a **mandatory final-review step**, and **property + reconstructed-preview rendering in the cart**. Keep everything under a new scope (`.sj-scope`) with its own `silverocean-jewellery.{css,js}`, touching only one shared file (`so-cart-drawer.liquid`) and never the Rakhi files. For Admin, ship **deterministic preview reconstruction via a Configuration ID + `Preview Reference` link** (theme-only, reliable) and treat a **hosted preview image** as an optional later enhancement requiring an app/Files API. Develop on a **duplicate of the live theme**, and do not code until the asset list, font decision, and product/variant plan are approved (Phase 2 gate).

---

### Appendix — exact references
- Live theme: `gid://shopify/OnlineStoreTheme/189958095100` ("PREVIEW — Partial COD + Prepaid 5% messaging", role MAIN).
- Rakhi section: `sections/rakhi-configurator.liquid` · engine: `assets/silverocean-rakhi-configurator.js` · CSS: `assets/silverocean-raksha.css` · loader: `snippets/raksha-assets.liquid` · page: `templates/page.personalised-rakhi.json`.
- Shared cart drawer (will need the one shared edit): `snippets/so-cart-drawer.liquid` (`renderItem()` ~lines 140–160, uses `item.image`/`options_with_values`, not `item.properties`).
- Base product: Personalised Rakhi ₹1,499 single variant (`9375197102332`). Add-ons: Deep Colour Engraving ₹300, Premium Gift Box ₹250, Greeting Card ₹50, Gift Message ₹99 (all separate ACTIVE products).
- Existing non-customizer page: `templates/page.design-your-own.json` (atelier lead form via AI block + `so-atelier-experience`).
- Jewellery products (necklace / mangalsutra / bracelet): **none exist yet** — must be created.
