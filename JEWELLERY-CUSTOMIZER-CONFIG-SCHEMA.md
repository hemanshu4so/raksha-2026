# Jewellery Customizer — Configuration Schema & Mapping

**Scaffold reference.** How the data-free engine connects to real Shopify data once Section H inputs arrive. No real products/prices/assets are encoded here.

## 1. Theme-Editor block model (section `custom-jewellery-builder`)
| Block | Key fields | Purpose |
|---|---|---|
| `category` | `cat_key` (necklace/mangalsutra/bracelet), `label`, **`product`**, `base_image`, `stage_aspect`, `name_x/y/max_w/base_px/rotate/color` | One per category. `product` supplies the Chain × Length variants + prices. Anchor fields deterministically position the name on the stage. Empty `product` ⇒ category `pending`. |
| `chain` | `cat_key`, `label`, `chain_key`, **`option_value`**, `image` | One per chain. `option_value` must exactly match the product's Chain option value. `image` = transparent PNG from Files (mangalsutra beads baked into the asset). |
| `length` | `cat_key`, `label`, `length_key`, **`option_value`** | One per length/size. `option_value` must exactly match the product's Length/Size option value. |
| `font` | `label`, `css_family` (SJFont1..4), `is_script` | Four self-hosted fonts. `css_family` references the `@font-face` slots in CSS. |

## 2. Variant resolution (Shopify-authoritative)
- Section serialises each category product's variants as `{ id, price, available, options[] }`.
- Engine resolves the selected variant by **membership**: a variant matches when its `options[]` contains *both* the chosen chain `option_value` *and* the chosen length `option_value` (position-independent — Chain can be option 1 or 2).
- Only a resolved, `available` variant with a non-empty name enables Continue/Confirm. The client posts only `variant.id` to `/cart/add.js`; price shown is informational, checkout price is Shopify's.

## 3. Configuration ID
`SJ-<CAT>-<base36 time><rand>` where CAT ∈ {NL, MS, BR}. Minted per added item; reused as `_sj_bundle`.

## 4. Line-item properties written
**Customer-visible:** `Category`, `Name`, `Font`, `Chain`, `Length`, `Configuration ID`.
**Admin-only (`_` prefix):** `_sj_category` (gating marker), `_font_id`, `_chain_id`, `_length_id`, `_variant_id`, `_sj_bundle`, `_preview_url`.

## 5. Preview Reference (deterministic reconstruction)
`_preview_url` = `<page>?sj_preview=1&cat=…&chain=<chain_key>&len=<length_key>&font=<font_id>&name=<name>&cfg=<id>`.
Loading that URL puts the section into `.sj-preview-mode` (controls hidden) and re-renders the exact composite from params. Theme-only; no stored image. **No image is persisted in Shopify Admin** — the order carries the reconstruction link + full textual config only.

## 6. Pending (empty) behaviour
With no `category` block wired to a product, the engine sets `data-sj-pending="true"`: a dashed notice shows, the UI is dimmed/disabled, and Add to Cart never fires. Invents nothing.

## 7. Cart-drawer gated patch — TO APPLY LATER (not yet applied)
Target: `snippets/so-cart-drawer.liquid`, inside the client-side `renderItem()` (~lines 147–160). **Only** augment lines whose properties include `_sj_category`; every other line (Rakhi included) renders exactly as today.

Pseudocode to insert when building a line's info block:
```js
// jewellery lines only — gated so Rakhi/others are unchanged
var props = item.properties || {};
if (props._sj_category) {
  var spec = ['Name','Font','Chain','Length'].filter(function(k){return props[k];})
    .map(function(k){return '<div class="so-sj-spec"><span>'+k+'</span><span>'+props[k]+'</span></div>';}).join('');
  var link = props._preview_url ? '<a class="so-sj-preview" href="'+props._preview_url+'" target="_blank" rel="noopener">View your design</a>' : '';
  // append spec + link into the existing .so-cartdrawer__info block
}
```
Underscore-prefixed properties are never displayed. Regression-test Rakhi cart after applying.

## 8. Changed/added files (this scaffold)
- **Added:** `sections/custom-jewellery-builder.liquid`; `snippets/jewellery-{assets,category-selector,name-input,font-selector,chain-selector,length-selector,live-preview,price-summary,final-review}.liquid`; `assets/silverocean-jewellery.{css,js}`; `templates/page.custom-jewellery.json`.
- **To add later (assets):** `assets/sj-font-01..04.woff2`; chain/base images via Content → Files.
- **To modify later (gated):** `snippets/so-cart-drawer.liquid` (§7).
- **Untouched:** all Rakhi files; the live theme.
