(function () {
  'use strict';
  if (window.JXReferenceContractsV32) return;

  var draftKey = 'jx-procurement-draft-v2';
  var regionOwnerKey = 'jx-reference-region-v32';
  var legacyKey = 'jx_hotel_manifest_v2';
  var autoRegion = null, writingRegion = false;
  var languageFallback = document.documentElement.getAttribute('data-site-language') === 'en' ? 'en' : 'zh';
  var payload = readJSON('referenceContractsV32');
  var data = payload && payload.version === 32 ? payload : {
    version: 32, meta: {}, i18n: { zh: {}, en: {} }, categories: [], categories58: {},
    mallItems: [], suppliers: [], supplementalSuppliers: [], cities: []
  };
  var allSuppliers = (data.suppliers || []).concat(data.supplementalSuppliers || []);
  var supplierIds = new Map(), categoryIds = new Map(), products = new Map(), cities = new Map();
  allSuppliers.forEach(function (profile) {
    supplierIds.set(profile.id, profile);
    (profile.aliases || []).forEach(function (id) { supplierIds.set(id, profile); });
  });
  (data.categories || []).forEach(function (category) {
    [category.id, category.slug, category.name, category.zh, category.en].forEach(function (key) {
      if (typeof key === 'string' && key) categoryIds.set(key, category);
    });
  });
  (data.mallItems || []).forEach(function (product) { products.set(product.id, product); });
  (data.cities || []).forEach(function (city) {
    [city.id, city.zh, city.zh.replace(/市$/, ''), city.en].forEach(function (key) { cities.set(key, city); });
  });
  // Parsed from server-owned public data. No account/profile form is read here.
  window.JX_DATA = data;

  function readJSON(id) {
    var node = document.getElementById(id);
    if (!node) return null;
    try { return JSON.parse(node.textContent || 'null'); } catch (_) { return null; }
  }
  function currentLanguage() {
    var language = window.JXI18n && window.JXI18n.language;
    return language === 'en' || language === 'zh' ? language : languageFallback;
  }
  function setLanguage(language) {
    if (language !== 'zh' && language !== 'en') return false;
    languageFallback = language;
    if (window.JXI18n && currentLanguage() !== language) window.JXI18n.setLanguage(language);
    return true;
  }
  try {
    Object.defineProperty(window, 'APP_LANG', { configurable: true, enumerable: true, get: currentLanguage, set: setLanguage });
  } catch (_) { /* An embedding page may already own a non-configurable alias. */ }

  function message(key, values, selectedLanguage) {
    var language = selectedLanguage || currentLanguage();
    var source = data.i18n && (data.i18n[language] || data.i18n.zh);
    var value = source && source[key] || '';
    Object.keys(values || {}).forEach(function (name) {
      var replacement = values[name];
      if (replacement && typeof replacement === 'object') replacement = replacement[language];
      value = value.split('{' + name + '}').join(String(replacement == null ? '' : replacement));
    });
    return value;
  }
  function notify(key, values, error, source) {
    var text = message(key, values);
    if (!text) return;
    if (window.JXI18n && typeof window.JXI18n.t === 'function') {
      var original = message(key, values, 'zh'), translated = window.JXI18n.t(original);
      // Use the real translator so a visible dynamic toast can also switch back
      // to Chinese; its reverse map must know the canonical message.
      if (currentLanguage() === 'zh' || translated !== original) text = translated;
    }
    if (window.JXUI && typeof window.JXUI.notify === 'function') {
      window.JXUI.notify(text, { tone: error ? 'error' : 'success', duration: error ? 6000 : 2500,
        transient: !error, source: source && source.nodeType === 1 ? source : undefined });
    } else document.dispatchEvent(new CustomEvent('jx:reference-feedback', { detail: { message: text, error: !!error } }));
  }
  function localized(value) { return window.JXI18n ? window.JXI18n.link(value) : value; }
  function sourceElement(source) { return source && source.nodeType === 1 ? source : document.activeElement; }
  function profileFor(value) {
    if (typeof value !== 'string') return null;
    var id = value.trim();
    if (id.startsWith('sup_')) id = id.slice(4);
    if (id.startsWith('/hotel/gys/')) id = id.slice(11).replace(/\/$/, '');
    return supplierIds.get(id) || null;
  }
  function openSupplierDrawer(id, trigger) {
    var profile = profileFor(id);
    if (!profile) { notify('supplierMissing', null, true, trigger); return false; }
    var api = window.JXSupplierPreviewV32;
    if (api && typeof api.open === 'function') {
      try { if (api.open(profile.id, sourceElement(trigger))) return true; } catch (_) {}
    }
    // Progressive fallback uses the existing real profile route. Never invent
    // a supplier record or send a company to an unrelated profile.
    if (profile.href && /^\/hotel\/gys\/[a-z-]+$/.test(profile.href)) {
      window.location.assign(localized(profile.href)); return true;
    }
    return false;
  }
  window.openSupplierDrawer = openSupplierDrawer;

  function atmosphere() { return window.JXAtmosphereV32 || window.JXAtmosphereV30; }
  var ambient = {
    spawnBurst: function (x, y, count) {
      var api = atmosphere();
      return api && typeof api.spawnBurst === 'function' ? api.spawnBurst(x, y, count) : false;
    }
  };
  var powder = {
    triggerLanguageMorph: function (applyNewLanguage, button) {
      if (typeof applyNewLanguage !== 'function') return Promise.resolve(false);
      var api = atmosphere();
      if (api && typeof api.triggerLanguageMorph === 'function') return api.triggerLanguageMorph(applyNewLanguage, button);
      // Language remains usable before the visual runtime is ready, with no
      // second canvas, ticker or duplicate prepare/finish sequence.
      try { return Promise.resolve(applyNewLanguage()); } catch (error) { return Promise.reject(error); }
    }
  };
  window.ambientParticles = ambient;
  window.textPowderMorph = powder;
  if (typeof window.initParticleEngines !== 'function') window.initParticleEngines = function () { return { ambientParticles: ambient, textPowderMorph: powder }; };

  function refreshReferenceLabels() {
    var dictionary = data.i18n && data.i18n[currentLanguage()] || {};
    document.querySelectorAll('[data-i18n],[data-reference-i18n]').forEach(function (node) {
      var key = node.getAttribute('data-reference-i18n') || node.getAttribute('data-i18n');
      if (Object.hasOwn(dictionary, key) && !/^(INPUT|TEXTAREA|SELECT)$/.test(node.tagName)) node.textContent = dictionary[key];
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (node) {
      var key = node.getAttribute('data-i18n-placeholder');
      if (Object.hasOwn(dictionary, key)) node.setAttribute('placeholder', dictionary[key]);
    });
    document.dispatchEvent(new CustomEvent('jx:reference-labels-refresh', { detail: { language: currentLanguage() } }));
  }
  // The scene controller owns its complete alias on the homepage. This small
  // fallback makes the reference method safe on other routes or before mount.
  if (!window.scrollCinematics) window.scrollCinematics = {
    refreshLanguageLabels: function () {
      refreshReferenceLabels();
      var api = window.JXScrollStoryV32;
      if (api && typeof api.refresh === 'function') api.refresh();
    }
  };

  function readDraft() {
    var raw = sessionStorage.getItem(draftKey);
    if (!raw) return {};
    var draft = JSON.parse(raw);
    if (!draft || typeof draft !== 'object' || Array.isArray(draft)) throw new Error('Invalid draft');
    return draft;
  }
  function persistDraft(draft) {
    var serialized = JSON.stringify(draft);
    sessionStorage.setItem(draftKey, serialized);
    return sessionStorage.getItem(draftKey) === serialized;
  }
  function pendingForm() {
    var form = document.getElementById('leadForm');
    return !!form && (form.dataset.state === 'pending' || form.getAttribute('aria-busy') === 'true');
  }
  function releaseRegionOwnership() {
    if (autoRegion && autoRegion.field) delete autoRegion.field.dataset.referenceRegion;
    autoRegion = null;
    try { sessionStorage.removeItem(regionOwnerKey); } catch (_) {}
  }
  function ownRegion(city, field, value, saved) {
    autoRegion = { city: city, field: field, lastValue: value };
    if (field) field.dataset.referenceRegion = city.zh;
    try {
      if (saved) sessionStorage.setItem(regionOwnerKey, JSON.stringify({ version: 1, region: city.zh, lastValue: value }));
      else sessionStorage.removeItem(regionOwnerKey);
    } catch (_) {}
  }
  function writeRegionField(city, field) {
    var value = city[currentLanguage()], saved = false;
    writingRegion = true;
    try {
      field.value = value;
      field.dispatchEvent(new Event('input', { bubbles: true }));
    } finally { writingRegion = false; }
    try { saved = readDraft().city === value; } catch (_) {}
    ownRegion(city, field, value, saved);
    return saved;
  }
  function refreshOwnedRegion() {
    if (!autoRegion || !autoRegion.field) return;
    var field = document.getElementById('lfCity'), form = document.getElementById('leadForm');
    if (field !== autoRegion.field || field.value !== autoRegion.lastValue || form && form.dataset.state === 'success') {
      releaseRegionOwnership(); return;
    }
    if (field.disabled || field.readOnly || pendingForm() || field.value === autoRegion.city[currentLanguage()]) return;
    writeRegionField(autoRegion.city, field);
  }
  function bindRegionOwnership() {
    var field = document.getElementById('lfCity'), form = document.getElementById('leadForm');
    if (!field) return;
    field.addEventListener('input', function () { if (!writingRegion && autoRegion) releaseRegionOwnership(); });
    if (form) form.addEventListener('submit', function () {
      // Once the original controller sends a snapshot, language changes must
      // not turn its successful receipt back into a newly edited form.
      if (pendingForm()) releaseRegionOwnership();
    });
    try {
      var ownership = JSON.parse(sessionStorage.getItem(regionOwnerKey) || 'null');
      var city = ownership && ownership.version === 1 && cities.get(ownership.region);
      if (city && [city.zh, city.en].indexOf(ownership.lastValue) !== -1 && field.value === ownership.lastValue) {
        autoRegion = { city: city, field: field, lastValue: ownership.lastValue };
        field.dataset.referenceRegion = city.zh; refreshOwnedRegion();
      }
    } catch (_) {}
  }
  function selectRegion(value, trigger) {
    var city = typeof value === 'string' && cities.get(value.trim());
    if (!city) { notify('regionInvalid', null, true, trigger); return { handled: false, saved: false }; }
    if (pendingForm()) { notify('formBusy', null, true, trigger); return { handled: false, saved: false }; }
    var field = document.getElementById('lfCity'), saved = false;
    if (field) {
      if (field.disabled || field.readOnly) return { handled: false, saved: false };
      // Let the original form controller preserve the entire draft, including
      // selected categories, unsaved edits, validation and receipt state.
      saved = writeRegionField(city, field);
      notify(saved ? 'regionSaved' : 'regionVolatile', { city: city }, !saved, trigger);
    } else {
      try { var draft = readDraft(); draft.city = city[currentLanguage()]; saved = persistDraft(draft); } catch (_) {}
      if (saved) ownRegion(city, null, city[currentLanguage()], true);
      notify(saved ? 'regionSaved' : 'draftUnavailable', { city: city }, !saved, trigger);
    }
    return { handled: !!field || saved, saved: saved, region: city.zh, value: city[currentLanguage()] };
  }
  function addCategory(value, trigger) {
    var category = typeof value === 'string' && categoryIds.get(value.trim());
    if (!category) { notify('categoryInvalid', null, true, trigger); return { handled: false, saved: false }; }
    if (pendingForm()) { notify('formBusy', null, true, trigger); return { handled: false, saved: false }; }
    var name = category.name, already = false;
    try { var prior = readDraft(); already = Array.isArray(prior.categories) && prior.categories.indexOf(name) !== -1; } catch (_) {}
    var detail = { category: name, source: sourceElement(trigger), handled: false, saved: false };
    document.dispatchEvent(new CustomEvent('jx:add-procurement-category', { detail: detail }));
    if (!detail.handled) {
      try {
        var draft = readDraft();
        if (draft.categories !== undefined && !Array.isArray(draft.categories)) throw new Error('Invalid categories');
        var current = draft.categories || [];
        if (current.some(function (item) { return typeof item !== 'string'; })) throw new Error('Invalid categories');
        draft.categories = current.indexOf(name) === -1 ? current.concat(name) : current;
        detail.saved = persistDraft(draft); detail.handled = detail.saved;
      } catch (_) {}
    }
    if (detail.saved) {
      window.dispatchEvent(new CustomEvent('jx:cart-change', { detail: { category: name, source: detail.source } }));
      if (!already) window.dispatchEvent(new CustomEvent('jx:procurement-added', { detail: { category: name, source: detail.source } }));
    }
    notify(detail.saved ? already ? 'categoryAlready' : 'categoryAdded' : 'draftUnavailable', { category: category }, !detail.saved, trigger);
    return { handled: detail.handled, saved: detail.saved, category: name };
  }

  function readLegacyManifest() {
    var raw;
    try { raw = localStorage.getItem(legacyKey); } catch (_) { return { status: 'unavailable', sourceKey: legacyKey, entries: [], unsupported: [] }; }
    if (!raw) return { status: 'empty', sourceKey: legacyKey, entries: [], unsupported: [] };
    var source;
    try { source = JSON.parse(raw); } catch (_) { return { status: 'invalid', sourceKey: legacyKey, entries: [], unsupported: [] }; }
    if (!Array.isArray(source) || source.length > 500) return { status: 'invalid', sourceKey: legacyKey, entries: [], unsupported: [] };
    var entries = [], unsupported = [];
    source.forEach(function (entry, index) {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) { unsupported.push({ index: index, reason: 'schema' }); return; }
      var mapped = null, id = typeof entry.id === 'string' ? entry.id : '', reference = typeof entry.refId === 'string' ? entry.refId : '';
      if (entry.type === 'supplier' && /^sup_[a-z-]+$/.test(id) && (!reference || id === 'sup_' + reference)) {
        var requestedSupplier = reference || id.slice(4), profile = profileFor(requestedSupplier);
        var category = profile && (categoryIds.get(requestedSupplier) || categoryIds.get((profile.categorySlugs || [])[0]) || categoryIds.get(profile.categoryName));
        if (category) mapped = { kind: 'category', category: category.name, supplierId: profile.id };
      } else if (entry.type === 'mall' && id.startsWith('mall_') && (!reference || id === 'mall_' + reference)) {
        var product = products.get(reference || id.slice(5));
        var quantity = entry.qty === undefined ? 1 : entry.qty;
        if (product && Number.isInteger(quantity) && quantity >= 1 && quantity <= 9999) mapped = { kind: 'product', productId: product.id, qty: quantity };
      } else if (entry.type === 'calc') {
        var calculation = /^calc_(y5|y8)_([1-9]\d?)$/.exec(id);
        var rooms = calculation && Number(calculation[2]);
        var productId = calculation && (calculation[1] === 'y5' ? 'FP_zhengying_y5_lite' : 'FP_zhengying_y8_block_iii');
        if (rooms && rooms <= 80 && products.has(productId)) mapped = { kind: 'product', productId: productId, qty: rooms };
      } else if (entry.type === 'category' && /^cat_c\d{2}$/.test(id) && (!reference || id === 'cat_' + reference)) {
        var selection = categoryIds.get(reference || id.slice(4));
        if (selection) mapped = { kind: 'category', category: selection.name };
      }
      if (mapped) entries.push(Object.assign({ legacyId: id }, mapped));
      else unsupported.push({ index: index, reason: 'unmapped' });
    });
    // This is a read-only compatibility view. In particular, a stale legacy
    // list cannot resurrect products removed from the current procurement list.
    return { status: 'ready', sourceKey: legacyKey, entries: entries, unsupported: unsupported };
  }

  document.addEventListener('jx:theatre-region', function (event) {
    if (!event.detail || event.detail.handled) return;
    var result = selectRegion(event.detail.region, event.target);
    event.detail.handled = result.handled; event.detail.saved = result.saved;
  });
  document.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var trigger = event.target && event.target.closest && event.target.closest('[data-category-request]');
    if (!trigger || trigger.disabled || trigger.getAttribute('aria-disabled') === 'true') return;
    var result = addCategory(trigger.getAttribute('data-category-request'), trigger);
    if (result.handled) event.preventDefault();
  });
  document.addEventListener('jx:languagechange', function (event) {
    if (event.detail && (event.detail.language === 'zh' || event.detail.language === 'en')) languageFallback = event.detail.language;
    refreshOwnedRegion();
    refreshReferenceLabels();
  });
  window.JXReferenceContractsV32 = {
    ready: !!payload && payload.version === 32, selectRegion: selectRegion, addCategory: addCategory,
    openSupplierDrawer: openSupplierDrawer, readLegacyManifest: readLegacyManifest,
    refreshLanguageLabels: refreshReferenceLabels, get language() { return currentLanguage(); }
  };
  bindRegionOwnership();
  refreshReferenceLabels();
  document.dispatchEvent(new CustomEvent('jx:reference-ready', { detail: window.JXReferenceContractsV32 }));
})();
