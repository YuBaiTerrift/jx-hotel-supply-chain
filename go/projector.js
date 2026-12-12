(function () {
  'use strict';
  var root = document.getElementById('projectorModels');
  if (!root) return;
  var status = document.getElementById('projectorStatus');
  var retry = document.getElementById('projectorRetry');
  var fallback = document.getElementById('projectorFallback');
  var title = document.getElementById('modelsTitle');
  var header = document.querySelector('.projector-header');
  var ids = ['FP_zhengying_y5_lite', 'FP_zhengying_y8_block_iii'];
  var skeleton = root.innerHTML, sequence = 0, controller = null, task = null, busy = false, suspended = false;
  var remembered = null, pendingJump = null, interactionSequence = 0;
  var detailsStates = new WeakMap();
  var imageJobs = [], imageObserver = null;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  var smoothDetails = !!(window.CSS && CSS.supports('selector(::details-content)') && CSS.supports('interpolate-size: allow-keywords'));

  function escape(value) { return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function motionAllowed() { return !reduce.matches && !(connection && connection.saveData) && !document.hidden; }
  function modelId(hash) { try { var id = decodeURIComponent(String(hash || '').replace(/^#/, '')); return ids.indexOf(id) >= 0 ? id : ''; } catch (_) { return ''; } }
  function priceValue(value) {
    if (typeof value !== 'number' && typeof value !== 'string' || value === '' || typeof value === 'string' && !value.trim()) return null;
    var number = Number(value); return Number.isFinite(number) && number >= 0 ? number : null;
  }
  function imageURL(value) {
    if (typeof value !== 'string' || !value.trim()) return '';
    try { var url = new URL(value, location.origin); return /^(https?:)$/.test(url.protocol) ? url.href : ''; } catch (_) { return ''; }
  }
  function setStatus(message, state) { status.textContent = message; status.dataset.state = state; root.dataset.state = state; }
  function setBusy(value) {
    busy = value; root.setAttribute('aria-busy', String(value));
    if (window.JXUI && JXUI.setBusy) JXUI.setBusy(retry, value, value ? '正在加载…' : undefined);
    else { retry.disabled = value; retry.setAttribute('aria-busy', String(value)); retry.textContent = value ? '正在加载…' : '重新加载'; }
  }
  function updateHeader() {
    if (header) document.documentElement.style.setProperty('--projector-header-height', Math.ceil(header.getBoundingClientRect().height) + 'px');
  }
  var headerObserver = window.ResizeObserver && header ? new ResizeObserver(updateHeader) : null;
  if (headerObserver) headerObserver.observe(header);
  window.addEventListener('resize', updateHeader, { passive: true });
  updateHeader();

  function updateJumpLinks() {
    var selected = modelId(location.hash);
    document.querySelectorAll('.model-jump a').forEach(function (link) {
      if (modelId(link.hash) === selected) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function focusModel(id, scroll) {
    var article = document.getElementById(id), heading = article && article.querySelector('h3');
    if (!article || !root.contains(article)) return false;
    if (heading) heading.focus({ preventScroll: true });
    if (scroll) article.scrollIntoView({ block: 'start', behavior: motionAllowed() ? 'smooth' : 'instant' });
    return true;
  }
  function finishJump() {
    var jump = pendingJump; pendingJump = null;
    if (!jump || modelId(location.hash) !== jump.id || document.activeElement !== jump.focus) return false;
    return focusModel(jump.id, true);
  }
  function rememberView() {
    var active = document.activeElement, article = active && active.closest && active.closest('[data-product]');
    return {
      open: Array.from(root.querySelectorAll('.model-details[open]')).map(function (details) { return details.dataset.model; }),
      focus: article && root.contains(article) && active.tagName === 'SUMMARY' ? article.id : ''
    };
  }
  function setDetailsLabel(details) {
    var label = details.querySelector('[data-details-label]');
    if (label) label.textContent = details.open ? '收起参数与采购说明' : '查看参数与采购说明';
  }
  function clearModelImages() {
    imageJobs.forEach(function (job) { job.dispose(); }); imageJobs = [];
    if (imageObserver) imageObserver.disconnect(); imageObserver = null;
  }
  function bindModelImages() {
    if (window.IntersectionObserver) imageObserver = new window.IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { if (entry.isIntersecting) { var job = imageJobs.find(function (item) { return item.frame === entry.target; }); if (job) job.arm(); } });
    }, { rootMargin: '200px' });
    root.querySelectorAll('[data-model-image]').forEach(function (frame) {
      var image = frame.querySelector('img'), button = frame.querySelector('[data-image-retry]'), feedback = frame.querySelector('.model-media-feedback'), message = frame.querySelector('[data-image-message]');
      var url = image.getAttribute('src'), live = true, loading = false, attempt = 0, timer = null, focusIntent = null;
      function clearTimer() { if (timer !== null) clearTimeout(timer); timer = null; }
      function buttonBusy(on) {
        if (window.JXUI && JXUI.setBusy) JXUI.setBusy(button, on, on ? '正在加载…' : undefined);
        else { button.disabled = on; button.setAttribute('aria-busy', String(on)); button.textContent = on ? '正在加载…' : '重试图片'; }
      }
      function finish(ticket, candidate, success) {
        if (!live || !loading || ticket !== attempt || candidate !== image) return;
        loading = false; clearTimer(); candidate.onload = null; candidate.onerror = null;
        if (imageObserver) imageObserver.unobserve(frame);
        var ownFocus = document.activeElement === button || focusIntent && focusIntent.interaction === interactionSequence && document.activeElement === document.body;
        frame.dataset.state = success ? 'ready' : 'error'; frame.setAttribute('aria-busy', 'false'); candidate.hidden = !success;
        buttonBusy(false); button.hidden = success; feedback.hidden = success;
        message.textContent = success ? '图片已加载' : '图片未能加载，请重试。';
        if (ownFocus) (success ? frame : button).focus({ preventScroll: true });
      }
      function arm() {
        if (!live || !loading || timer !== null) return;
        if (imageObserver) imageObserver.unobserve(frame);
        var ticket = attempt, candidate = image; candidate.loading = 'eager';
        timer = setTimeout(function () { finish(ticket, candidate, false); }, 12000);
      }
      function start(retryImage) {
        if (!live || loading) return;
        var ticket = ++attempt; loading = true;
        focusIntent = document.activeElement === button ? { interaction: interactionSequence } : null;
        if (retryImage) {
          var next = document.createElement('img'); next.alt = image.alt; next.width = 600; next.height = 400; next.decoding = 'async'; next.loading = 'eager';
          image.replaceWith(next); image = next;
        }
        var candidate = image;
        frame.dataset.state = 'loading'; frame.setAttribute('aria-busy', 'true'); candidate.hidden = false; feedback.hidden = false;
        message.textContent = '正在加载图片…'; button.hidden = !retryImage; buttonBusy(true);
        candidate.onload = function () { finish(ticket, candidate, candidate.naturalWidth > 0); };
        candidate.onerror = function () { finish(ticket, candidate, false); };
        if (retryImage) candidate.src = url;
        if (!imageObserver || retryImage) arm(); else imageObserver.observe(frame);
        if (candidate.complete) Promise.resolve().then(function () { finish(ticket, candidate, candidate.naturalWidth > 0); });
      }
      imageJobs.push({ frame: frame, arm: arm, dispose: function () { live = false; clearTimer(); image.onload = null; image.onerror = null; } });
      button.addEventListener('click', function () { start(true); }); start(false);
    });
  }
  function render(products, focusIntent) {
    var found = new Map();
    products.forEach(function (p) { if (p && ids.indexOf(p.id) >= 0 && typeof p.name === 'string' && p.name.trim() && !found.has(p.id)) found.set(p.id, p); });
    var list = ids.map(function (id) { return found.get(id); }).filter(Boolean);
    root.innerHTML = list.map(function (p) {
      var memberPrice = priceValue(p.memberPrice), marketPrice = priceValue(p.marketPrice);
      var price = memberPrice == null ? marketPrice : memberPrice;
      var label = memberPrice == null ? '整套采购价' : '会员整套价';
      var amount = price == null ? '咨询报价' : '¥' + price.toLocaleString('zh-CN') + '<small> / ' + escape(typeof p.unit === 'string' && p.unit.trim() ? p.unit : '套') + '</small>';
      var image = imageURL(p.image), contentId = 'parameters-' + p.id;
      var media = image ? '<div class="model-media" data-model-image data-state="loading" aria-busy="true" role="group" aria-label="' + escape(p.name) + '产品图片" tabindex="-1"><img src="' + escape(image) + '" alt="' + escape(p.name) + '" width="600" height="400" loading="lazy" decoding="async"><div class="model-media-feedback" role="status" aria-live="polite" aria-atomic="true"><span data-image-message>正在加载图片…</span><button class="model-image-retry" type="button" data-image-retry data-motion-press hidden>重试图片</button></div></div>' : '<div class="model-media-empty">暂无产品图片</div>';
      var details = typeof p.detail === 'string' && p.detail.trim() ? '<details class="model-details" data-model="' + escape(p.id) + '"' + (remembered && remembered.open.indexOf(p.id) >= 0 ? ' open' : '') + '><summary aria-controls="' + contentId + '" data-motion-press><span data-details-label>查看参数与采购说明</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary><div class="model-details-content" id="' + contentId + '"><p>' + escape(p.detail) + '</p></div></details>' : '';
      return '<article class="projector-model" id="' + escape(p.id) + '" data-product="' + escape(p.id) + '">' + media + '<div class="projector-model-body"><h3 tabindex="-1">' + escape(p.name) + '</h3><p class="model-spec">' + escape(typeof p.spec === 'string' ? p.spec : '') + '</p><div class="model-price">' + amount + '</div><span class="model-price-label">' + (price == null ? '按配置确认报价' : label + ' · 含投影仪、幕布、支架和安装') + '</span><div class="projector-actions"><a class="projector-button" data-motion-press href="/mall?product=' + encodeURIComponent(p.id) + '">查看商品详情</a><a class="model-graphics-link" href="/mall?product=' + encodeURIComponent(p.id) + '&section=graphics">查看图文介绍</a></div>' + details + '</div></article>';
    }).join('');
    root.querySelectorAll('.model-details').forEach(function (details) { setDetailsLabel(details); detailsStates.set(details, details.open); });
    bindModelImages();
    root.style.removeProperty('min-height');
    fallback.hidden = !!list.length;
    fallback.href = list.length ? '/mall' : '/hotel?quoteMode=project#lead';
    fallback.textContent = list.length ? '进入采购商城' : '登记采购需求';
    setStatus(list.length ? '共 ' + list.length + ' 款在售型号' : '当前暂无在售型号，可登记采购需求。', list.length ? 'ready' : 'empty');
    var retryFocus = document.activeElement === retry || focusIntent && focusIntent.retry && focusIntent.interaction === interactionSequence && document.activeElement === document.body;
    if (!finishJump() && retryFocus) title.focus({ preventScroll: true });
    if (remembered && remembered.focus && document.activeElement === document.body) {
      var restored = root.querySelector('[data-model="' + remembered.focus + '"] summary');
      if (restored) restored.focus({ preventScroll: true });
    }
    if (!remembered && window.JXExperienceV3 && motionAllowed()) JXExperienceV3.animateIn(root.querySelectorAll('.projector-model'), { distance: 7, duration: 280, stagger: 25 });
    remembered = null;
    retry.hidden = true;
    updateJumpLinks();
  }
  function cancelRequest() {
    sequence += 1;
    if (controller) controller.abort();
    controller = null; task = null; setBusy(false);
  }
  function loadModels(force) {
    if (busy && !force) return task;
    if (force) cancelRequest();
    var ticket = ++sequence, requestController = new AbortController();
    var focusIntent = { retry: document.activeElement === retry, interaction: interactionSequence };
    controller = requestController; suspended = false;
    setBusy(true); setStatus('正在加载在售型号…', 'loading'); fallback.hidden = true;
    clearModelImages();
    root.innerHTML = skeleton;
    task = (async function () {
      try {
        var response = await Promise.resolve().then(function () {
          if (!window.JXUI || !JXUI.request) throw new Error('商品暂时无法加载，请重试。');
          return JXUI.request('/api/public/mall-content', { cache: 'no-store', credentials: 'same-origin', timeoutMs: 12000, signal: requestController.signal });
        });
        if (ticket !== sequence || suspended) return;
        if (!response.ok) throw new Error('暂时无法加载商品信息，请重新加载。');
        var data = await response.json();
        if (ticket !== sequence || suspended) return;
        if (!data || !data.ok || !Array.isArray(data.products)) throw new Error('商品信息加载不完整，请重试。');
        render(data.products, focusIntent);
      } catch (error) {
        if (ticket !== sequence || suspended || requestController.signal.aborted) return;
        root.innerHTML = ''; root.style.removeProperty('min-height');
        var message = error && error.code === 'REQUEST_TIMEOUT' ? '加载时间较长，请重试。' : error && error.code === 'OFFLINE' ? '设备当前离线，联网后可重新加载。' : '暂时无法加载商品信息，请重试。';
        setStatus(message, 'error');
        retry.hidden = false; fallback.hidden = false; fallback.href = '/mall'; fallback.textContent = '进入采购商城';
      } finally {
        if (ticket === sequence) {
          controller = null; task = null; setBusy(false);
          if (root.dataset.state === 'error' && focusIntent.retry && focusIntent.interaction === interactionSequence && document.activeElement === document.body) retry.focus({ preventScroll: true });
        }
      }
    })();
    return task;
  }
  retry.addEventListener('click', function () { loadModels(false); });
  root.addEventListener('toggle', function (event) {
    var details = event.target;
    if (!details.matches || !details.matches('.model-details') || !root.contains(details)) return;
    setDetailsLabel(details);
    var wasOpen = detailsStates.get(details); detailsStates.set(details, details.open);
    var content = details.querySelector('.model-details-content');
    if (details.open && wasOpen !== true && !smoothDetails && content && window.JXExperienceV3 && motionAllowed()) JXExperienceV3.animateIn(content, { distance: 4, duration: 220 });
    if (!details.open && content && content.contains(document.activeElement)) details.querySelector('summary').focus({ preventScroll: true });
  }, true);
  document.querySelectorAll('.model-jump a').forEach(function (link) {
    link.addEventListener('click', function (event) {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var id = modelId(link.hash); if (!id) return;
      if (!focusModel(id, false)) pendingJump = { id: id, focus: document.activeElement };
    });
  });
  function cancelPendingNavigation(event) {
    interactionSequence += 1;
    // Scrolling or reading keys on a shortcut are newer intent too. A real
    // activation establishes its own jump in the subsequent click handler.
    pendingJump = null;
    if (remembered) remembered.focus = '';
  }
  document.addEventListener('pointerdown', cancelPendingNavigation, { passive: true });
  document.addEventListener('keydown', function (event) { if (!['Shift','Control','Alt','Meta'].includes(event.key)) cancelPendingNavigation(event); });
  document.addEventListener('wheel', cancelPendingNavigation, { passive: true });
  document.addEventListener('touchmove', cancelPendingNavigation, { passive: true });
  window.addEventListener('hashchange', function () { if (pendingJump && modelId(location.hash) !== pendingJump.id) pendingJump = null; updateJumpLinks(); });
  window.addEventListener('pagehide', function () {
    suspended = true; cancelRequest();
    // A second quick departure during revalidation has only skeletons. Keep the
    // last real reading state until a replacement catalog actually renders.
    if (root.dataset.state === 'ready') remembered = rememberView();
    clearModelImages(); pendingJump = null;
    var height = root.getBoundingClientRect().height;
    if (height) root.style.setProperty('min-height', Math.ceil(height) + 'px');
    root.innerHTML = skeleton; setStatus('正在加载在售型号…', 'loading'); root.setAttribute('aria-busy', 'true'); retry.hidden = true; fallback.hidden = true;
    if (headerObserver) headerObserver.disconnect();
  });
  window.addEventListener('pageshow', function (event) {
    if (!event.persisted) return;
    if (headerObserver) headerObserver.observe(header);
    updateHeader(); loadModels(true);
  });
  var initialId = modelId(location.hash);
  if (initialId) pendingJump = { id: initialId, focus: document.activeElement };
  updateJumpLinks();
  loadModels(false);
})();
