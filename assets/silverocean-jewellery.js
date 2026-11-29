/* ============================================================================
   Silver Ocean — Personalised Jewellery Customizer engine.

   Shared customization engine for all three categories (Necklace, Mangalsutra,
   Bracelet). Fully data-driven: it reads ONE JSON config blob emitted by the
   section from Theme-Editor blocks + real Shopify product variants. It invents
   nothing — with an empty/pending config it renders an inert "pending" state and
   keeps Add to Cart disabled.

   Isolated: one instance per [data-sj-config]. No shared state with Rakhi.
   Pricing is Shopify-authoritative: the client only ever posts a real variant
   id resolved from the (chain x length) pair; displayed price is informational.

   SCAFFOLD status: architecture complete; activates fully once products,
   variants, chain/base images and fonts are supplied and wired via blocks.
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- helpers ---------- */
  function money(paise) {
    var n = (Number(paise) || 0) / 100;
    return '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  // length-aware font scaling so long names never clip/overflow the stage
  function scaledSize(text, base, min) {
    var len = Math.max((text || '').length, 3), f = 1;
    if (len > 5 && len <= 8) f = 0.82;
    else if (len > 8 && len <= 11) f = 0.66;
    else if (len > 11 && len <= 15) f = 0.54;
    else if (len > 15) f = 0.44;
    return Math.max(min, Math.round(base * f));
  }
  function sanitizeName(raw, limit) {
    return String(raw || '').replace(/[^a-zA-Z0-9 ]/g, '').slice(0, limit || 20);
  }
  function qp(name) {
    try { return new URLSearchParams(window.location.search).get(name); } catch (e) { return null; }
  }

  /* ---------- init one instance ---------- */
  function init(root) {
    if (root.__sj) { return; } root.__sj = true;

    var sid = root.getAttribute('data-sj-config');
    var dataEl = document.querySelector('[data-sj-config-data="' + sid + '"]');
    if (!dataEl) { return; }
    var D;
    try { D = JSON.parse(dataEl.textContent); } catch (e) { return; }

    var $ = function (s) { return root.querySelector(s); };
    var $$ = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };

    // ---- pending / empty-config guard ----
    var hasCats = D.categories && D.categories.length > 0;
    if (!hasCats) { root.setAttribute('data-sj-pending', 'true'); }

    var byId = function (list, id) { for (var i = 0; i < (list || []).length; i++) { if (list[i].id === id) { return list[i]; } } return (list || [])[0] || null; };
    var catChains = function (catKey) { return (D.chains || []).filter(function (c) { return c.cat === catKey; }); };
    var catLengths = function (catKey) { return (D.lengths || []).filter(function (l) { return l.cat === catKey; }); };

    /* ---------- state ---------- */
    var firstCat = (D.categories || [])[0] || null;
    var state = {
      catKey: firstCat ? firstCat.key : null,
      name: '',
      fontId: (D.fonts[0] || {}).id || null,
      chainId: null,
      lengthId: null
    };
    (function seedCat() {
      if (!state.catKey) { return; }
      var ch = catChains(state.catKey), ln = catLengths(state.catKey);
      state.chainId = (ch[0] || {}).id || null;
      state.lengthId = (ln[0] || {}).id || null;
    })();

    /* ---------- derived ---------- */
    function activeCat() { return (D.categories || []).filter(function (c) { return c.key === state.catKey; })[0] || null; }
    function activeChain() { return byId(catChains(state.catKey), state.chainId); }
    function activeLength() { return byId(catLengths(state.catKey), state.lengthId); }
    function activeFont() { return byId(D.fonts, state.fontId); }

    // Shopify-authoritative variant resolution: match a variant whose option
    // values contain BOTH the chosen chain value AND the chosen length value
    // (position-independent). Returns null when no valid/available variant.
    function resolveVariant() {
      var cat = activeCat(); if (!cat || cat.pending || !cat.variants) { return null; }
      var ch = activeChain(), ln = activeLength();
      if (!ch || !ln) { return null; }
      for (var i = 0; i < cat.variants.length; i++) {
        var v = cat.variants[i], opts = v.options || [];
        if (opts.indexOf(ch.optionValue) !== -1 && opts.indexOf(ln.optionValue) !== -1) { return v; }
      }
      return null;
    }
    function isValid() {
      var v = resolveVariant();
      return !!(v && v.available && state.name.trim().length > 0);
    }

    /* ---------- configuration id (deterministic per item) ---------- */
    function catCode(key) { return ({ necklace: 'NL', mangalsutra: 'MS', bracelet: 'BR' }[key]) || 'SJ'; }
    function makeConfigId() {
      return 'SJ-' + catCode(state.catKey) + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    }

    /* ---------- preview compositing (shared renderer) ---------- */
    function renderPreviewInto(stage, st) {
      if (!stage) { return; }
      var cat = (D.categories || []).filter(function (c) { return c.key === st.catKey; })[0];
      if (!cat) { return; }
      var ch = byId(catChains(st.catKey), st.chainId);
      var font = byId(D.fonts, st.fontId);
      if (cat.aspect) { stage.style.aspectRatio = cat.aspect; }

      // base layer
      var baseEl = stage.querySelector('[data-sj-base]');
      if (baseEl) { baseEl.style.display = cat.baseImg ? '' : 'none'; if (cat.baseImg) { baseEl.setAttribute('src', cat.baseImg); } }
      // chain layer (swapped on selection; length is spec-only in v1 and does not alter the image)
      var chainEl = stage.querySelector('[data-sj-chain]');
      if (chainEl) { chainEl.style.display = (ch && ch.img) ? '' : 'none'; if (ch && ch.img) { chainEl.setAttribute('src', ch.img); } }
      // name layer, positioned by the category's deterministic anchor config
      var nameEl = stage.querySelector('[data-sj-name]');
      if (nameEl) {
        var a = cat.anchor || {};
        var raw = (st.name || '').trim();
        var disp = raw ? (font && font.script ? (raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase()) : raw.toUpperCase())
                       : (font && font.script ? 'Name' : 'NAME');
        nameEl.textContent = disp;
        nameEl.style.left = (a.x != null ? a.x : 50) + '%';
        nameEl.style.top = (a.y != null ? a.y : 50) + '%';
        nameEl.style.maxWidth = (a.maxW != null ? a.maxW : 80) + '%';
        nameEl.style.fontFamily = (font && font.family) || 'serif';
        nameEl.style.fontSize = scaledSize(disp, a.px || 30, 12) + 'px';
        nameEl.style.transform = 'translate(-50%,-50%) rotate(' + (a.rot || 0) + 'deg)';
        if (a.color) { nameEl.style.color = a.color; }
      }
    }

    /* ---------- selection styling ---------- */
    function mark(sel, activeId) {
      $$(sel).forEach(function (el) { el.setAttribute('aria-pressed', el.getAttribute('data-id') === activeId ? 'true' : 'false'); });
    }

    /* ---------- main render ---------- */
    function render() {
      if (!hasCats) { setAdd(false, 'Configuration pending'); return; }

      // show chains/lengths for the active category only
      $$('[data-sj-chain-opt]').forEach(function (el) { el.classList.toggle('sj-hide', el.getAttribute('data-cat') !== state.catKey); });
      $$('[data-sj-length-opt]').forEach(function (el) {
        var show = el.getAttribute('data-cat') === state.catKey;
        el.classList.toggle('sj-hide', !show);
      });

      // keep selection within the active category
      var chs = catChains(state.catKey), lns = catLengths(state.catKey);
      if (!byId(chs, state.chainId)) { state.chainId = (chs[0] || {}).id || null; }
      if (!byId(lns, state.lengthId)) { state.lengthId = (lns[0] || {}).id || null; }

      // mark availability per length for the current chain
      var cat = activeCat(), ch = activeChain();
      $$('[data-sj-length-opt]').forEach(function (el) {
        if (el.getAttribute('data-cat') !== state.catKey) { return; }
        var lv = el.getAttribute('data-optval'), avail = false;
        if (cat && cat.variants && ch) {
          for (var i = 0; i < cat.variants.length; i++) {
            var v = cat.variants[i], o = v.options || [];
            if (o.indexOf(ch.optionValue) !== -1 && o.indexOf(lv) !== -1 && v.available) { avail = true; break; }
          }
        }
        el.setAttribute('data-unavailable', avail ? 'false' : 'true');
      });

      mark('[data-sj-cat]', catKeyToBlockId(state.catKey));
      mark('[data-sj-font]', state.fontId);
      mark('[data-sj-chain-opt]', state.chainId);
      mark('[data-sj-length-opt]', state.lengthId);

      // preview (builder stage)
      renderPreviewInto($('[data-sj-stage="builder"]'), state);

      // caption
      var capEl = $('[data-sj-caption]');
      if (capEl && cat) { capEl.textContent = cat.label + (ch ? ' · ' + ch.label : ''); }

      // price + availability. In dev-mock mode there is no real price (no product
      // is connected), so we show a neutral placeholder instead of a fabricated amount.
      var v = resolveVariant();
      var priceTxt = v ? (D.dev ? '—' : money(v.price)) : 'Select options';
      $$('[data-sj-total]').forEach(function (t) { t.textContent = priceTxt; });
      var bd = $('[data-sj-breakdown]');
      if (bd && v) {
        var pv = D.dev ? 'Set by Shopify variant' : esc(money(v.price));
        bd.innerHTML = '<div class="sj-breakdown__row"><span>' + esc(cat.label) + '</span><span>' + pv + '</span></div>';
      }
      setAdd(isValid());
    }

    function catKeyToBlockId(key) { var c = (D.categories || []).filter(function (x) { return x.key === key; })[0]; return c ? c.id : null; }

    function setAdd(enabled, label) {
      $$('[data-sj-continue]').forEach(function (b) {
        if (enabled) { b.removeAttribute('disabled'); b.removeAttribute('aria-disabled'); }
        else { b.setAttribute('disabled', 'disabled'); b.setAttribute('aria-disabled', 'true'); }
        if (label) { var l = b.querySelector('[data-sj-continue-label]'); if (l) { l.textContent = label; } }
      });
    }

    /* ---------- wire controls ---------- */
    $$('[data-sj-cat]').forEach(function (el) {
      el.addEventListener('click', function () {
        var c = (D.categories || []).filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
        if (!c) { return; }
        state.catKey = c.key; state.chainId = null; state.lengthId = null; render();
      });
    });
    $$('[data-sj-font]').forEach(function (el) { el.addEventListener('click', function () { state.fontId = el.getAttribute('data-id'); render(); }); });
    $$('[data-sj-chain-opt]').forEach(function (el) { el.addEventListener('click', function () { state.chainId = el.getAttribute('data-id'); render(); }); });
    $$('[data-sj-length-opt]').forEach(function (el) {
      el.addEventListener('click', function () {
        if (el.getAttribute('data-unavailable') === 'true') { return; }
        state.lengthId = el.getAttribute('data-id'); render();
      });
    });

    var nameInput = $('[data-sj-name-input]');
    var charLimit = D.charLimit || 20;
    if (nameInput) {
      nameInput.addEventListener('input', function () {
        var clean = sanitizeName(nameInput.value, charLimit);
        if (clean !== nameInput.value) { nameInput.value = clean; }
        state.name = clean;
        var cc = $('[data-sj-charcount]'); if (cc) { cc.textContent = clean.length; }
        render();
      });
    }

    /* ---------- keyboard a11y for custom controls ---------- */
    var OPT = '[data-sj-cat],[data-sj-font],[data-sj-chain-opt],[data-sj-length-opt]';
    $$(OPT).forEach(function (el) {
      if (!el.hasAttribute('tabindex')) { el.setAttribute('tabindex', '0'); }
      if (!el.getAttribute('role')) { el.setAttribute('role', 'button'); }
    });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        var o = e.target.closest(OPT); if (o) { e.preventDefault(); o.click(); }
      }
    });

    /* ---------- final review (mandatory) ---------- */
    var review = $('[data-sj-review]');
    function openReview() {
      if (!isValid()) { msg('Please complete your design (name + available options).', true); return; }
      var cat = activeCat(), ch = activeChain(), ln = activeLength(), font = activeFont(), v = resolveVariant();
      renderPreviewInto($('[data-sj-stage="review"]'), state);
      setSpec('category', cat.label);
      setSpec('name', state.name.trim());
      setSpec('font', font ? font.label : '');
      setSpec('chain', ch ? ch.label : '');
      setSpec('length', ln ? ln.label : '');
      setSpec('price', v ? (D.dev ? '— (set by Shopify variant)' : money(v.price)) : '');
      if (review) { review.setAttribute('data-open', 'true'); }
    }
    function closeReview() { if (review) { review.setAttribute('data-open', 'false'); } }
    function setSpec(k, val) { var el = $('[data-sj-spec="' + k + '"]'); if (el) { el.textContent = val; } }

    $$('[data-sj-continue]').forEach(function (b) { b.addEventListener('click', openReview); });
    $$('[data-sj-review-edit]').forEach(function (b) { b.addEventListener('click', closeReview); });
    $$('[data-sj-review-close]').forEach(function (b) { b.addEventListener('click', closeReview); });

    /* ---------- add to cart (gated marker keeps Rakhi/others untouched) ---------- */
    var busy = false;
    $$('[data-sj-confirm]').forEach(function (b) { b.addEventListener('click', addToCart); });
    if (D.dev) { confirmLabel('Preview Only — Cart Disabled (dev)'); }

    function buildPreviewUrl(cfgId) {
      var cat = activeCat(), ch = activeChain(), ln = activeLength(), font = activeFont();
      var base = window.location.origin + window.location.pathname;
      var p = new URLSearchParams({
        sj_preview: '1', cat: state.catKey || '', chain: (ch && ch.key) || '',
        len: (ln && ln.key) || '', font: (font && font.id) || '', name: state.name.trim(), cfg: cfgId
      });
      return base + '?' + p.toString();
    }

    function addToCart() {
      if (busy) { return; }
      var v = resolveVariant();
      // revalidate the FULL configuration right before submit — the review config is the submitted config
      if (!v || !v.available || !state.name.trim()) { msg('Configuration invalid — please review.', true); return; }
      busy = true; confirmLabel('Adding…');

      var cat = activeCat(), ch = activeChain(), ln = activeLength(), font = activeFont();
      var cfgId = makeConfigId();
      var props = {};
      // customer-visible
      props['Category'] = cat.label;
      props['Name'] = state.name.trim();
      props['Font'] = font ? font.label : '';
      props['Chain'] = ch ? ch.label : '';
      props['Length'] = ln ? ln.label : '';
      props['Configuration ID'] = cfgId;
      // admin-only (underscore = hidden from customer, visible in Admin)
      props['_sj_category'] = state.catKey;        // gating marker for the cart drawer
      props['_font_id'] = font ? font.id : '';
      props['_chain_id'] = ch ? ch.key : '';
      props['_length_id'] = ln ? ln.key : '';
      props['_variant_id'] = String(v.id);
      props['_sj_bundle'] = cfgId;
      props['_preview_url'] = buildPreviewUrl(cfgId);

      var items = [{ id: v.id, quantity: 1, properties: props }];

      // DEV-MOCK: the cart-property architecture is fully built, but real ordering
      // stays disabled until real Shopify products/variants exist. Show the exact
      // line-item payload that WOULD be posted; never hit /cart/add.js with a mock id.
      if (D.dev) {
        busy = false; confirmLabel('Preview Only — Cart Disabled (dev)');
        var dp = $('[data-sj-dev-payload]');
        if (dp) { dp.hidden = false; dp.textContent = JSON.stringify({ items: items }, null, 2); }
        msg('Development preview — Add to Cart is disabled until real Shopify products exist. The exact line-item payload is shown below.', true);
        return;
      }

      fetch('/cart/add.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ items: items })
      })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, body: j }; }); })
        .then(function (res) {
          busy = false; confirmLabel('Confirm Design & Add to Cart');
          if (!res.ok) { msg((res.body && res.body.description) || 'Could not add to cart.', true); return; }
          closeReview(); msg('Added to cart ✓', false);
          fetch('/cart.js', { headers: { 'Accept': 'application/json' } })
            .then(function (r) { return r.json(); })
            .then(function (cart) {
              document.querySelectorAll('[data-cart-count],[data-so-count]').forEach(function (el) { el.textContent = cart.item_count; });
              var trigger = document.querySelector('.js-header-cart, [data-so-cart-open]');
              if (trigger) { trigger.click(); }
            }).catch(function () {});
        })
        .catch(function () { busy = false; confirmLabel('Confirm Design & Add to Cart'); msg('Network error — please try again.', true); });
    }

    function confirmLabel(t) { $$('[data-sj-confirm-label]').forEach(function (el) { el.textContent = t; }); }
    function msg(t, err) { $$('[data-sj-msg]').forEach(function (el) { el.style.color = err ? 'var(--sj-err)' : 'var(--sj-ok)'; el.textContent = t; }); }

    /* ---------- preview-mode (deterministic reconstruction from order link) ---------- */
    (function previewMode() {
      if (qp('sj_preview') !== '1' || !hasCats) { return; }
      root.classList.add('sj-preview-mode');
      var cat = qp('cat'), chainKey = qp('chain'), lenKey = qp('len'), fontId = qp('font'), nm = qp('name');
      if (cat) { state.catKey = cat; }
      var ch = catChains(state.catKey).filter(function (c) { return c.key === chainKey; })[0];
      var ln = catLengths(state.catKey).filter(function (l) { return l.key === lenKey; })[0];
      if (ch) { state.chainId = ch.id; }
      if (ln) { state.lengthId = ln.id; }
      if (fontId) { state.fontId = fontId; }
      state.name = sanitizeName(nm, charLimit);
      renderPreviewInto($('[data-sj-stage="builder"]'), state);
    })();

    render();
  }

  /* ---------- boot ---------- */
  function boot(scope) { (scope || document).querySelectorAll('[data-sj-config]').forEach(init); }
  if (document.readyState !== 'loading') { boot(document); }
  else { document.addEventListener('DOMContentLoaded', function () { boot(document); }); }
  document.addEventListener('shopify:section:load', function (e) { boot(e.target); });
})();
