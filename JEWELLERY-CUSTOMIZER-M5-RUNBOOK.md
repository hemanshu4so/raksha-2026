# Jewellery Customizer — M5 Execution Runbook (implementation-ready)

**Date:** 29 November 2026 · **Status:** DOCUMENTATION ONLY — nothing in here has been executed. No products/variants/files created, no theme code/settings changed, real Add to Cart not enabled, nothing published, live theme + Rakhi untouched.
**Targets when executed:** DEV theme `gid://shopify/OnlineStoreTheme/190698750204` only · products created as **DRAFT**.
**Schema verified** against Admin API 2026-10 (read-only introspection): `productCreate`, `productVariantsBulkCreate`, `fileCreate` input shapes and the `ProductVariantInventoryPolicy` / `ProductVariantsBulkCreateStrategy` enums are confirmed below.

> Legend: **[SUPPLY]** = real value from Silver Ocean (never invented here). Run order is top-to-bottom; each step lists **Inputs → Mutation/Action → Expected output → Verify**.

---

## Contract recap (what the live code requires)
- Each product: **Option 1 `Chain` × Option 2 `Length`/`Size`**; one variant per combination with its own INR price.
- The engine resolves a variant by **option-value string equality** — a chain block's `option_value` and a length block's `option_value` must match the variant's option values **character-exact** (including the `"` in `16"`). No variant-ID table to maintain.
- Made-to-order → `inventoryPolicy: CONTINUE`, `tracked: false`.
- Going live = connect the product in the Category block + set option values/images + **turn `dev_mock_mode` off** (also auto-off once any category has a product). **No code changes.**

---

## STEP 0 — Pre-flight (read-only; safe)
**Inputs:** none.
**Actions (queries only):**
```graphql
# 0a. Confirm no products exist yet with the target handles
{ a: productByHandle(handle:"custom-name-necklace"){ id }
  b: productByHandle(handle:"custom-name-mangalsutra"){ id }
  c: productByHandle(handle:"custom-name-bracelet"){ id } }
# 0b. Confirm DEV theme + version to roll back to
{ theme(id:"gid://shopify/OnlineStoreTheme/190698750204"){ id name role } }
```
**Expected:** all three `product*` = `null`; theme role `UNPUBLISHED`.
**Verify:** record the current DEV theme commit (latest M6 = `76ae2f7f`) as the rollback point.

---

## STEP 1 — Create the 3 products as DRAFT (`productCreate`)
Run once per product. `productCreate` makes the product + options + **one** default variant (first value of each option); STEP 2 then builds the full matrix and removes that default.

**Confirmed input:** `productCreate(product: ProductCreateInput, media: [CreateMediaInput!])`. `ProductCreateInput` fields used: `title`, `descriptionHtml`, `handle`, `vendor`, `productType`, `tags`, `status`, `templateSuffix`, `productOptions:[{name, position, values:[{name}]}]`.

**Mutation (template):**
```graphql
mutation CreateProduct($p: ProductCreateInput!) {
  productCreate(product: $p) {
    product { id title handle status
      options { id name position optionValues { id name } } }
    userErrors { field message }
  }
}
```
**Variables — Necklace (fill [SUPPLY]):**
```json
{ "p": {
  "title": "[SUPPLY e.g. Custom Name Necklace — 925 Silver]",
  "handle": "custom-name-necklace",
  "descriptionHtml": "[SUPPLY — include: 'Manufacturing takes 4–5 business days after order confirmation. Courier transit time is additional and depends on the delivery location and courier service.']",
  "vendor": "Silver Ocean",
  "productType": "[SUPPLY e.g. Personalised Jewellery]",
  "tags": ["custom-jewellery"],
  "status": "DRAFT",
  "productOptions": [
    { "name": "Chain",  "position": 1, "values": [ {"name":"[SUPPLY chain A]"}, {"name":"[SUPPLY chain B]"}, {"name":"[SUPPLY chain C]"} ] },
    { "name": "Length", "position": 2, "values": [ {"name":"[SUPPLY len 1]"}, {"name":"[SUPPLY len 2]"}, {"name":"[SUPPLY len 3]"} ] }
  ]
} }
```
- **Mangalsutra:** same, `handle: custom-name-mangalsutra`, Option 2 name `Length`.
- **Bracelet:** same, `handle: custom-name-bracelet`, **Option 2 name `Size`** with values S/M/L [SUPPLY].
- Do **not** set `templateSuffix` on the product (that's a *page* template, not a product template).

**Expected output:** `product.id` (record all three GIDs), `status: DRAFT`, `options` echoing Chain/Length(or Size) with the supplied values; `userErrors: []`.
**Verify:** `userErrors` empty; option names/values exactly as supplied (these strings are the matching keys later). Save each `product.id`.

---

## STEP 2 — Create the full variant matrix (`productVariantsBulkCreate`)
One call per product. Create **every Chain × Length/Size combination** with price, SKU and made-to-order inventory, and remove the auto default variant.

**Confirmed input:** `productVariantsBulkCreate(productId: ID!, strategy: ProductVariantsBulkCreateStrategy, variants:[ProductVariantsBulkInput!]!)`.
`ProductVariantsBulkInput` used: `optionValues:[{optionName, name}]`, `price` (Money string), `compareAtPrice?`, `inventoryPolicy` (`CONTINUE`|`DENY`), `inventoryItem:{ sku, tracked, requiresShipping }`.
`strategy` enum: `DEFAULT | PRESERVE_STANDALONE_VARIANT | REMOVE_STANDALONE_VARIANT` → use **`REMOVE_STANDALONE_VARIANT`**.

**Mutation (template):**
```graphql
mutation AddVariants($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
  productVariantsBulkCreate(productId: $productId, strategy: REMOVE_STANDALONE_VARIANT, variants: $variants) {
    productVariants { id title sku price selectedOptions { name value } }
    userErrors { field message }
  }
}
```
**Variables — one object per combination (Necklace example shape, values [SUPPLY]):**
```json
{ "productId": "gid://shopify/Product/[SUPPLY necklace id]",
  "variants": [
    { "optionValues": [ {"optionName":"Chain","name":"[SUPPLY chain A]"}, {"optionName":"Length","name":"[SUPPLY len 1]"} ],
      "price": "[SUPPLY e.g. 2499.00]",
      "inventoryPolicy": "CONTINUE",
      "inventoryItem": { "sku": "[SUPPLY e.g. SO-NL-<CHAIN>-<LEN>]", "tracked": false, "requiresShipping": true } }
    /* …one object for EVERY chain×length cell… */
  ]
}
```
**Rules:**
- `optionValues[].name` must **character-exactly** equal the option values from STEP 1 (and later the block `option_value`).
- Create one variant per cell; **omit** cells marked unavailable [SUPPLY], or create them then set `inventoryPolicy: DENY` with no stock so they read unavailable.
- `price` is a string decimal in store currency (INR). Optional `compareAtPrice` [SUPPLY if used].

**Expected output:** `productVariants[]` = N items (N = #chains × #lengths minus any excluded), each with `selectedOptions`, `sku`, `price`; `userErrors: []`.
**Verify:** count matches the matrix; every `selectedOptions` pair is unique; prices correct; SKUs follow the convention (STEP 3).

---

## STEP 3 — SKU generation & validation
- **Pattern:** `SO-<CAT>-<CHAINCODE>-<SIZECODE>` — `<CAT>`∈`NL|MS|BR`; `<CHAINCODE>`,`<SIZECODE>` = short uppercase codes [SUPPLY]. Example **format only**: `SO-NL-CABLE-16`.
- SKUs live on `variant.inventoryItem.sku`; the **customizer does not read SKUs** (resolves by option value) — SKUs are for Silver Ocean's manufacturing/inventory.
- **Validation query** (per product):
```graphql
{ product(id:"gid://shopify/Product/[SUPPLY]"){ title
    variants(first:100){ nodes { sku price selectedOptions { name value } } } } }
```
- **Checks:** every variant has a non-empty unique SKU matching the pattern; (chain,length) pairs unique; variant count == matrix size; no stray default "Default Title" variant remains.

---

## STEP 4 — Upload jewellery assets to Files & map to blocks
Transparent PNGs (chains + base/name-plate) go to **Shopify Files**; the Category/Chain blocks reference them via image-picker (`shopify://shop_images/<file>`).

**Option A (recommended, no code):** Shopify Admin → **Content → Files → Upload** the [SUPPLY] PNGs (naming e.g. `sj-necklace-chain-cable.png`). Then in the Theme Editor (STEP 6) pick them in each block's image field.

**Option B (GraphQL):** `stagedUploadsCreate` (get upload target) → HTTP PUT the bytes → `fileCreate(files:[{ originalSource:<resourceUrl>, contentType: IMAGE, alt, filename, duplicateResolutionMode: APPEND_UUID }])`. Confirmed: `fileCreate(files:[FileCreateInput!]!)`; files process async — poll `files(query:...){ nodes { id fileStatus alt } }` until `READY`.

**Asset spec (from M5 plan §A.7):** PNG-24+alpha, ~1000–1400px long edge, consistent lighting/padding within a category, ≤~300 KB; **mangalsutra beads rendered in the chain asset**; no stock/generic images.
**Asset→block map:** base/name-plate PNG → Category block `base_image`; each chain PNG → that Chain block `image`.
**Verify:** each file `fileStatus: READY`; thumbnails correct; each needed block has a selected image.

---

## STEP 5 — Upload the 4 licensed fonts (theme assets)
Fonts are **theme assets** (`assets/sj-font-01..04.woff2`), referenced by the `@font-face` slots `SJFont1..4` already in `silverocean-jewellery.css`.

**Action:** write them to the DEV theme via `themeFilesUpsert` with `BASE64` body (same mechanism already used for deploys), then `theme_commit`:
```graphql
mutation UploadFonts($themeId: ID!, $files: [OnlineStoreThemeFilesUpsertFileInput!]!) {
  themeFilesUpsert(themeId: $themeId, files: $files) { upsertedThemeFiles { filename } userErrors { filename message } }
}
```
`files = [{ filename:"assets/sj-font-01.woff2", body:{ type: BASE64, value:"[SUPPLY base64]" } }, …04]`.
**Alternative (no code):** Admin → DEV theme → **Edit code → Assets → Add a new asset** → upload each `.woff2`.
**Verify:** 4 files present under `assets/`; in the Theme Editor set each Font block `css_family` to `'SJFont1', serif` … `'SJFont4', serif` and `is_script` (true for script faces); the preview `Aa` chips render in the licensed faces.
**Decision needed:** supply 4 `.woff2` **or** approve keeping a web-font fallback (then skip this step and set `css_family` to the approved stacks).

---

## STEP 6 — Theme Editor block configuration (DEV theme, per category)
Do this in **Admin → DEV theme `190698750204` → Customize → the `custom-jewellery` page** (the blocks currently hold mock data; replace per category). Each field maps to the engine exactly:

| Block | Field → value |
|---|---|
| **Category** | `cat_key` = `necklace`/`mangalsutra`/`bracelet` · `label` [SUPPLY] · **`product`** = the real product · `base_image` = Files PNG · `stage_aspect` [SUPPLY e.g. 3/4] · name anchor `name_x/y/max_w/base_px/rotate/color` [SUPPLY or defaults] |
| **Chain** (×N) | `cat_key` · `label` [SUPPLY] · `chain_key` slug [SUPPLY] · **`option_value`** = EXACT Chain value from STEP 1 · `image` = Files PNG |
| **Length** (×M) | `cat_key` · `label` [SUPPLY] · `length_key` slug [SUPPLY] · **`option_value`** = EXACT Length/Size value from STEP 1 |
| **Font** (×4) | `label` · `css_family` = `SJFont1..4` · `is_script` |

**Alternative (code):** edit `templates/page.custom-jewellery.json` block settings via `themeFilesUpsert`/`theme_bash` — but **image-picker values must be `shopify://shop_images/<file>`** and are far easier to set in the Theme Editor UI.
**Critical check:** each Chain/Length block `option_value` is character-identical to the product option value (copy-paste from the STEP 3 validation query output). A mismatch = that combo resolves to "no variant" (safe failure: Continue disabled).

---

## STEP 7 — Safe `dev_mock_mode` transition
- Connecting a real **product** to any Category block already sets `dev_on=false` (mock auto-disables). For cleanliness also set the section setting **`dev_mock_mode` = off** (Theme Editor → section → uncheck "DEVELOPMENT ONLY — load mock data").
- **Effect:** dev banner gone · prices show real variant prices (not "—") · **real Add to Cart enabled automatically** (engine's dev guard no longer applies) · synthesised mock variants no longer emitted.
- **Order of operations:** finish STEPS 1–6 (products + assets + fonts + blocks) **first**, verify variant resolution (STEP 8A), **then** flip `dev_mock_mode` off. Do not flip it off while categories are still unwired (that would show the pending state).
- **Note:** enabling real Add to Cart is implied by this toggle; per current approvals, **get explicit sign-off before flipping it** if you want cart POSTs to stay disabled during data-entry.

---

## STEP 8 — DEV-only test cases
### 8A. Data integrity (GraphQL + config parity — no storefront needed)
- For each product, run the STEP 3 validation query; build the (chain,length)→price table.
- **Parity check:** for every Chain block `option_value` × Length block `option_value`, confirm a variant exists with those exact `selectedOptions`. Any gap = fix the block `option_value` or create the missing variant. **Expected:** 100% of valid cells resolve.

### 8B. Functional UI (DEV preview; mirrors the passing Playwright suite, re-run on real data)
Already green on mock (33 customizer + 14 cart checks). Re-verify on real data: category switch; name→preview; 4 fonts (licensed faces render); each chain swaps the real chain image; each length selectable; **price now shows the real INR variant price**; availability (unavailable cell disabled); final review shows real price; config id `SJ-<CAT>-…`; long-name scaling; sanitisation; preview-mode reconstruction.

### 8C. Real cart → Admin (needs storefront access to the DEV page)
- Caveat: the DEV preview page is **unpublished** → not reachable on the public storefront. Options to test real add-to-cart: (a) a short, approved publish-cycle of the preview page; or (b) test from a Shopify theme-preview session that can render the page. **This is a gated decision — do not publish without approval.**
- When reachable: add each category to cart → cart drawer shows the gated spec (Category/Name/Font/Chain/Length/Design ID + "View your design") → checkout draft → **Admin order** line shows all visible + `_`-properties and a working `_preview_url`. **Expected:** price at checkout == variant price; every manufacturing field present.

---

## STEP 9 — Rollback procedures
Apply the smallest rollback that fixes the failure.

| Failure | Rollback |
|---|---|
| Product created wrong | `productUpdate` to fix, or `productDelete(input:{id})` and recreate. While DRAFT it is invisible to customers. |
| Variants wrong (prices/options) | `productVariantsBulkUpdate` to correct, or `productVariantsBulkDelete(productId, variantsIds)` then re-run STEP 2. |
| Uploaded a bad asset | `fileDelete(fileIds:[...])` (only files you added); re-upload. |
| Font asset wrong | `themeFilesUpsert` to replace, or `themeFilesDelete` the `assets/sj-font-0X.woff2`. |
| Block wiring wrong | In Theme Editor, clear the Category `product` / fix `option_value`; or restore the DEV page template. Clearing all products re-enables mock automatically. |
| Need to revert the whole DEV theme | Roll the DEV theme back to commit **`76ae2f7f`** (pre-M5) via theme version history. |
| Mock accidentally left off with unwired categories | Re-check **`dev_mock_mode`** on; the pending state returns, nothing customer-facing breaks (DEV is unpublished anyway). |

**Invariants that must hold throughout rollback:** live theme `189958095100` untouched; Rakhi files untouched; nothing published; real Add to Cart stays off until explicitly approved.

---

## Required inputs before execution (hand-off checklist)
Per category: product title+description, product type/tags/weight; chains (label · exact `option_value` · slug · PNG); lengths/sizes (label · exact `option_value` · slug); **price per cell (INR)** + any excluded cells; base PNG + name anchor (or "defaults"); SKU codes (or accept pattern).
Global: 4 `.woff2` fonts (or approve fallback); production-page decision; explicit go-ahead to (1) create DRAFT products, (2) later flip `dev_mock_mode`/enable real Add to Cart, (3) the STEP 8C storefront test method.
