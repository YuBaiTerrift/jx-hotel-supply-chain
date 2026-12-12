(function () {
  'use strict';
  function tr(value){return window.JXI18n ? window.JXI18n.t(value) : value;}
  var $ = function (id) { return document.getElementById(id); };
  var root = $('projectorBudget'), catalog = $('projectorBudgetCatalog');
  if (!root || !catalog) return;
  var input = $('budgetRooms'), range = $('budgetRange'), minus = $('budgetMinus'), plus = $('budgetPlus');
  var add = $('budgetAdd'), status = $('budgetStatus'), error = $('budgetRoomsError');
  document.addEventListener('jx:languagechange',function(){if(input.validity.customError)input.setCustomValidity(tr(input.validationMessage));});
  var modelIds = ['FP_zhengying_y5_lite', 'FP_zhengying_y8_block_iii'];
  var cartKey = 'jx_mall_cart_v1', products = [], productMap = new Map(), models = [];
  var selected = '', rooms = 12, composing = false, rangeFrame = 0, pendingRooms = null;
  var announceTimer = 0, lastAdded = '', lastSavedCart = '', previewMotion = null;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  function escape(value) { return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function money(value) { return '¥' + value.toLocaleString('zh-CN', { maximumFractionDigits: 2 }); }
  function currentModel() { return productMap.get(selected); }
  function signature() { return selected + ':' + rooms; }
  function setStatus(message, tone) { status.textContent = message; status.dataset.tone = tone || ''; status.hidden = !message; }
  function cancelPreviewMotion() { if (previewMotion) previewMotion.cancel(); previewMotion = null; }
  function animatePreview() {
    cancelPreviewMotion();
    var image = $('budgetImage');
    if (reduce.matches || connection && connection.saveData || document.hidden || !image.animate) return;
    var animation = image.animate([{ opacity: .55 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
    previewMotion = animation;
    animation.onfinish = animation.oncancel = function () { if (previewMotion === animation) previewMotion = null; };
  }
  function announce() {
    clearTimeout(announceTimer);
    announceTimer = setTimeout(function () {
      announceTimer = 0;
      if (!document.hidden && input.getAttribute('aria-invalid') !== 'true') $('budgetAnnounce').textContent = currentModel().name + '，' + rooms + ' 间，预估 ' + money(Math.round(currentModel().marketPrice * 100) * rooms / 100) + '。';
    }, 180);
  }
  function quantityMessage(value) {
    var raw = String(value);
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(Number(raw))) return '请填写 1–80 之间的整数。';
    if (Number(raw) < 1 || Number(raw) > 80) return '房间数量需在 1–80 间之间。';
    return '';
  }
  function showQuantityError(message, focus) {
    input.setCustomValidity(tr(message));
    input.setAttribute('aria-invalid', String(!!message));
    error.textContent = message ? message + ' 当前仍按 ' + rooms + ' 间估算。' : '';
    error.hidden = !message;
    $('budgetTotalLabel').textContent = message ? '上次有效数量的预估' : '按公开价预估';
    if (message) { clearTimeout(announceTimer); announceTimer = 0; $('budgetAnnounce').textContent = ''; }
    if (focus) input.focus({ preventScroll: true });
  }
  function render() {
    var product = currentModel();
    if (!product) return;
    var total = Math.round(product.marketPrice * 100) * rooms / 100;
    $('budgetTotal').textContent = money(total);
    $('budgetFormula').textContent = money(product.marketPrice) + ' / 套 × ' + rooms + ' 间';
    $('budgetModelName').textContent = product.name;
    range.value = String(rooms);
    range.style.setProperty('--budget-range-progress', ((rooms - 1) / 79 * 100) + '%');
    range.setAttribute('aria-valuetext', rooms + ' 间，预估 ' + money(total));
    var invalid = input.getAttribute('aria-invalid') === 'true';
    minus.disabled = !invalid && rooms === 1;
    plus.disabled = !invalid && rooms === 80;
    add.disabled = lastAdded === signature();
    add.textContent = add.disabled ? '该配置已加入清单' : '将配置加入清单';
    if ((document.activeElement === minus && minus.disabled) || (document.activeElement === plus && plus.disabled)) input.focus({ preventScroll: true });
  }
  function configurationChanged() {
    if (lastAdded && lastAdded !== signature()) { lastAdded = ''; setStatus(''); }
    else if (status.dataset.tone === 'error') setStatus('');
  }
  function commitInput(focus) {
    if (composing) return false;
    var message = quantityMessage(input.value);
    showQuantityError(message, !!message && focus);
    if (message) { render(); return false; }
    var previous = rooms;
    rooms = Number(input.value);
    if (rooms !== previous) configurationChanged();
    render();
    if (rooms !== previous) announce();
    return true;
  }
  function cancelRangeFrame() { if (rangeFrame) cancelAnimationFrame(rangeFrame); rangeFrame = 0; }
  function applyRange(value) {
    cancelRangeFrame(); pendingRooms = null;
    // A range gesture is an explicit replacement, unlike rounding typed text.
    if (quantityMessage(value)) return;
    rooms = Number(value); input.value = String(rooms); composing = false;
    showQuantityError('', false); configurationChanged(); render(); announce();
  }
  function flushRange() { if (pendingRooms !== null) applyRange(pendingRooms); }
  function queueRange(value) {
    pendingRooms = value;
    if (!rangeFrame) rangeFrame = requestAnimationFrame(function () { rangeFrame = 0; flushRange(); });
  }
  function stepRooms(delta) {
    flushRange();
    if (!commitInput(true)) return;
    var next = rooms + delta;
    if (next < 1 || next > 80) return;
    input.value = String(next); commitInput(false);
  }
  // Use the same normalized rows and operation merge as the homepage and mall.
  // Every write rereads storage, so another page's completed edits are retained.
  function readCart() {
    var raw;
    try { raw = localStorage.getItem(cartKey) || '[]'; } catch (_) { return null; }
    try {
      var saved = JSON.parse(raw), found = new Map();
      if (Array.isArray(saved)) saved.forEach(function (line) {
        var product = productMap.get(line && line.id), quantity = Number(line && line.qty);
        if (product && Number.isFinite(quantity) && quantity > 0) found.set(product.id, { id: product.id, qty: Math.min(9999, Math.max(product.minQty || 1, Math.floor(quantity))) });
      });
      return Array.from(found.values());
    } catch (_) { return []; }
  }
  function applyCartOperations(base, operations) {
    var rows = new Map(base.map(function (line) { return [line.id, { id: line.id, qty: line.qty }]; }));
    operations.forEach(function (operation) {
      var product = productMap.get(operation.id), line = rows.get(operation.id);
      if (!product || operation.type !== 'add') return;
      rows.set(operation.id, { id: operation.id, qty: (line ? line.qty : 0) + operation.qty });
    });
    return Array.from(rows.values());
  }
  function saveConfiguration() {
    var latest = readCart();
    if (latest === null) return { error: '清单暂时无法读取，还没有加入。请检查浏览器的存储权限后重试。' };
    var existing = latest.find(function (line) { return line.id === selected; });
    if ((existing ? existing.qty : 0) + rooms > 9999) return { error: '清单里这款商品最多保留 9,999 套。请先查看并调整清单，本次配置还没有加入。' };
    var next = applyCartOperations(latest, [{ type: 'add', id: selected, qty: rooms }]);
    try {
      var value = JSON.stringify(next);
      localStorage.setItem(cartKey, value);
      lastSavedCart = value;
      return { cart: next };
    } catch (_) { return { error: '清单暂时无法保存，还没有加入。当前配置已保留，请稍后再试。' }; }
  }
  function addConfiguration(event) {
    event.preventDefault(); flushRange();
    if (!commitInput(true) || lastAdded === signature()) return;
    var result = saveConfiguration();
    if (result.error) { setStatus(result.error, 'error'); return; }
    var fromAdd = document.activeElement === add;
    lastAdded = signature(); render();
    setStatus('已加入 ' + currentModel().name + '，' + rooms + ' 套。可前往采购清单核对数量。', 'success');
    window.dispatchEvent(new CustomEvent('jx:cart-change', { detail: { lines: result.cart.length } }));
    // Keep the keyboard on an actionable control after the add button disables.
    if (fromAdd) $('budgetView').focus({ preventScroll: true });
  }
  function refreshConfirmation() {
    if (!lastAdded) return;
    var current;
    try { current = localStorage.getItem(cartKey) || '[]'; } catch (_) { return; }
    if (current !== lastSavedCart) { lastAdded = ''; setStatus('采购清单已有更新，可查看清单核对。'); render(); }
  }
  try {
    products = JSON.parse(catalog.textContent);
    if (!Array.isArray(products)) throw new Error('catalog');
    products.forEach(function (product) {
      if (product && typeof product.id === 'string' && product.id) productMap.set(product.id, product);
    });
    models = modelIds.map(function (id) { return productMap.get(id); }).filter(function (product) {
      return product && typeof product.name === 'string' && product.name.trim() && typeof product.marketPrice === 'number' && Number.isFinite(product.marketPrice) && product.marketPrice >= 0 && (product.minQty || 1) === 1;
    });
    if (!models.length) throw new Error('models');
  } catch (_) {
    root.dataset.state = 'error';
    setStatus('预算价格暂时不可用，请到采购商城查看最新型号与报价。', 'error');
    $('budgetView').href = '/mall'; $('budgetView').textContent = '进入采购商城';
    return;
  }
  selected = models[0].id;
  $('budgetModelOptions').innerHTML = models.map(function (product, index) {
    return '<label class="projector-budget-model"><input type="radio" name="budgetModel" value="' + escape(product.id) + '"' + (!index ? ' checked' : '') + '><span><strong>' + escape(product.name) + '</strong><small>每间配置 1 套</small></span><b>' + money(product.marketPrice) + '<small> / 套</small></b></label>';
  }).join('');
  input.disabled = range.disabled = false;
  root.dataset.state = 'ready'; setStatus(''); render();
  function selectModel(value) {
    if (!models.some(function (product) { return product.id === value; })) return;
    flushRange(); selected = value; configurationChanged();
    var product = currentModel(), image = $('budgetImage');
    image.src = product.image; image.alt = product.name;
    render(); animatePreview(); if (input.getAttribute('aria-invalid') !== 'true') announce();
  }
  selectModel(selected);
  $('budgetModelOptions').addEventListener('change', function (event) { if (event.target.name === 'budgetModel') selectModel(event.target.value); });
  input.addEventListener('compositionstart', function () { cancelRangeFrame(); pendingRooms = null; composing = true; });
  input.addEventListener('compositionend', function () { composing = false; commitInput(false); });
  input.addEventListener('input', function (event) { cancelRangeFrame(); pendingRooms = null; if (!composing && !event.isComposing) commitInput(false); });
  input.addEventListener('change', function () { commitInput(false); });
  input.addEventListener('blur', function () { commitInput(false); });
  input.addEventListener('keydown', function (event) {
    if (composing || event.isComposing || event.keyCode === 229) return;
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') { event.preventDefault(); stepRooms(event.key === 'ArrowUp' ? 1 : -1); }
    else if (event.key === 'Enter') { event.preventDefault(); if (commitInput(true)) announce(); }
  });
  minus.addEventListener('click', function () { stepRooms(-1); });
  plus.addEventListener('click', function () { stepRooms(1); });
  range.addEventListener('input', function () { queueRange(this.value); });
  range.addEventListener('change', function () { applyRange(this.value); });
  $('budgetForm').addEventListener('submit', addConfiguration);
  window.addEventListener('storage', function (event) { if (event.key === cartKey || event.key === null) refreshConfirmation(); });
  window.addEventListener('pagehide', function () { flushRange(); clearTimeout(announceTimer); announceTimer = 0; cancelPreviewMotion(); });
  window.addEventListener('pageshow', function (event) { if (event.persisted) refreshConfirmation(); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { flushRange(); clearTimeout(announceTimer); announceTimer = 0; cancelPreviewMotion(); }
    else refreshConfirmation();
  });
  if (reduce.addEventListener) reduce.addEventListener('change', cancelPreviewMotion); else if (reduce.addListener) reduce.addListener(cancelPreviewMotion);
  if (connection && connection.addEventListener) connection.addEventListener('change', cancelPreviewMotion);
})();
