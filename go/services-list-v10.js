(function () {
  'use strict';
  // Restore only the same committed search, in place or on this history entry.
  function recordId(card) { return card && (card.getAttribute('data-job-id') || card.getAttribute('data-business-id')); }
  function canonicalText(value, node) {
    if (node && node.closest('[translate="no"],[data-i18n-skip]')) return value;
    return window.JXI18n ? window.JXI18n.source(value) : value;
  }
  function description(card) { var node = card.querySelector('.public-job-description,.opportunity-description'); return canonicalText(node ? node.textContent : '', node); }
  function cards(list) { return Array.from(list.querySelectorAll('[data-job-id],[data-business-id]')); }
  function actionOf(element) {
    if (!element) return null;
    if (element.matches('.card-detail-toggle')) return { selector: '.card-detail-toggle' };
    if (element.matches('[data-apply]')) return { selector: '[data-apply]' };
    if (element.matches('[data-inquiry]')) return { selector: '[data-inquiry]' };
    if (element.matches('.job-source-link,.source-link')) return { selector: '.job-source-link,.source-link', href: element.getAttribute('href') };
    return null;
  }
  var entries = new WeakMap(), stateKey = 'jxServiceReadingV11';
  // Store only list reading metadata in this history entry, never form data.
  function signature(card) {
    var text = description(card), first = 2166136261, second = 5381;
    for (var i = 0; i < text.length; i++) { first = Math.imul(first ^ text.charCodeAt(i), 16777619); second = Math.imul(second, 33) ^ text.charCodeAt(i); }
    return text.length.toString(36) + ':' + (first >>> 0).toString(36) + ':' + (second >>> 0).toString(36);
  }
  function unchanged(card, saved) { return saved.signature ? signature(card) === saved.signature : !!saved.description && description(card) === canonicalText(saved.description, card.querySelector('.public-job-description,.opportunity-description')); }
  function safeAction(action) {
    if (!action || !['.card-detail-toggle', '[data-apply]', '[data-inquiry]', '.job-source-link,.source-link'].includes(action.selector)) return null;
    if (action.selector === '.job-source-link,.source-link') return typeof action.href === 'string' ? { selector: action.selector, href: action.href } : null;
    return { selector: action.selector };
  }
  function returningNavigation() {
    try {
      var navigation = window.performance && window.performance.getEntriesByType && window.performance.getEntriesByType('navigation')[0];
      return navigation ? navigation.type === 'back_forward' : !!(window.performance && window.performance.navigation && window.performance.navigation.type === 2);
    } catch (_) { return false; }
  }
  function readEntry() {
    try {
      var saved = history.state && history.state[stateKey];
      if (!returningNavigation() || !saved || saved.version !== 1 || saved.path !== location.pathname || typeof saved.key !== 'string' || !Array.isArray(saved.expanded)) return null;
      function valid(item) { return item && typeof item.id === 'string' && typeof item.signature === 'string'; }
      var focus = valid(saved.focus) && safeAction(saved.focus.action);
      return { key: saved.key, expanded: saved.expanded.filter(valid).map(function (item) { return { id: item.id, signature: item.signature }; }),
        focus: focus ? { id: saved.focus.id, signature: saved.focus.signature, action: focus } : null,
        anchor: valid(saved.anchor) && Number.isFinite(saved.anchor.offset) ? { id: saved.anchor.id, signature: saved.anchor.signature, offset: saved.anchor.offset } : null,
        y: Number.isFinite(saved.y) && saved.y >= 0 ? saved.y : 0, returning: true };
    } catch (_) { return null; }
  }
  function writeEntry(saved) {
    try {
      var previous = history.state;
      if (previous !== null && (typeof previous !== 'object' || Array.isArray(previous))) return;
      var next = Object.assign({}, previous); if (saved) next[stateKey] = saved; else delete next[stateKey];
      history.replaceState(next, '', location.href);
    } catch (_) { /* A blocked/full history store must not block the page. */ }
  }
  function visible(card) { var rect = card.getBoundingClientRect(); return rect.bottom > 0 && rect.top < window.innerHeight; }
  function focusRecord(list, element) {
    var card = element && element.closest('[data-job-id],[data-business-id]'), action = actionOf(element);
    return card && list.contains(card) && action ? { id: recordId(card), signature: signature(card), action: action } : null;
  }
  var detailViews = new WeakMap();
  function measureDetails(list) {
    var compact = window.matchMedia('(max-width: 640px)').matches;
    cards(list).forEach(function (card) {
      var content = card.querySelector('.public-job-description,.opportunity-description');
      var button = card.querySelector('.card-detail-toggle');
      if (!content || !button || !content.getBoundingClientRect().width) return;
      var style = getComputedStyle(content);
      var lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.8;
      var lines = parseFloat(style.getPropertyValue('--service-preview-lines')) || 4;
      var moreText = content.scrollHeight > lineHeight * lines + 1;
      var moreFacts = compact && (card.querySelectorAll('.public-tags span').length > 3 ||
        card.querySelectorAll('.opportunity-facts span').length > 4 ||
        card.querySelectorAll('.opportunity-highlights span').length > 2);
      var buttonFocused = document.activeElement === button;
      button.hidden = !moreText && !moreFacts;
      if (button.hidden && buttonFocused) {
        content.setAttribute('tabindex', '-1'); content.focus({ preventScroll: true });
      }
    });
  }
  function refreshDetails(list) {
    if (!list) return;
    measureDetails(list);
    if (detailViews.has(list)) return;
    var frame = 0, observer;
    function queue() {
      if (frame || document.hidden || !list.isConnected) return;
      frame = requestAnimationFrame(function () { frame = 0; if (list.isConnected) measureDetails(list); });
    }
    if (window.ResizeObserver) {
      observer = new ResizeObserver(queue);
      observer.observe(list);
    } else window.addEventListener('resize', queue, { passive: true });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) queue(); });
    document.addEventListener('jx:languagechange', queue);
    window.addEventListener('pagehide', function () { cancelAnimationFrame(frame); frame = 0; if (observer) observer.disconnect(); });
    window.addEventListener('pageshow', function (event) { if (event.persisted) { if (observer) observer.observe(list); queue(); } });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(queue);
    detailViews.set(list, true);
  }
  window.JXServiceListView = {
    refreshDetails: refreshDetails,
    connect: function (list, options) {
      if (!list || entries.has(list)) return;
      var pending = readEntry(), wantedKey = null, lastFocus = null;
      var intentEvents = ['pointerdown', 'touchstart', 'keydown', 'wheel', 'input', 'change'];
      function stopWatching() { intentEvents.forEach(function (name) { document.removeEventListener(name, interrupt, true); }); }
      function interrupt() { if (!pending) return; pending = null; stopWatching(); writeEntry(null); }
      function save() {
        var key = options.key(); if (key === null || key !== wantedKey) return;
        var current = cards(list), focused = focusRecord(list, document.activeElement) || lastFocus;
        var focusedCard = focused && current.find(function (card) { return recordId(card) === focused.id && unchanged(card, focused) && visible(card); });
        var anchor = focusedCard || current.find(visible);
        writeEntry({ version: 1, path: location.pathname, key: key,
          expanded: current.filter(function (card) { return card.classList.contains('expanded'); }).map(function (card) { return { id: recordId(card), signature: signature(card) }; }),
          focus: focusedCard ? focused : null,
          anchor: anchor ? { id: recordId(anchor), signature: signature(anchor), offset: anchor.getBoundingClientRect().top } : null,
          y: Math.max(0, window.scrollY || 0) });
      }
      function remember(event) {
        var target = event.target.closest('.card-detail-toggle,[data-apply],[data-inquiry],.job-source-link,.source-link');
        if (target) lastFocus = focusRecord(list, target); save();
      }
      list.addEventListener('focusin', remember); list.addEventListener('click', remember);
      window.addEventListener('pagehide', save);
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') save(); });
      if (pending) intentEvents.forEach(function (name) { document.addEventListener(name, interrupt, { capture: true, passive: true }); });
      entries.set(list, {
        begin: function (key) { if (wantedKey !== null && wantedKey !== key) lastFocus = null; wantedKey = key; if (pending && pending.key !== key) interrupt(); },
        take: function (key) {
          var saved = pending; pending = null; stopWatching();
          if (!saved || saved.key !== key) return null;
          if (document.activeElement && document.activeElement !== document.body && document.activeElement !== document.documentElement) { saved.focus = null; saved.position = false; }
          return saved;
        },
        save: save
      });
    },
    begin: function (list, key) { entries.get(list)?.begin(key); },
    returning: function (list, key) { return entries.get(list)?.take(key) || null; },
    complete: function (list, view, focused, count) {
      if (view && view.returning && view.position !== false) {
        var anchor = view.anchor && cards(list).find(function (card) { return recordId(card) === view.anchor.id && unchanged(card, view.anchor); });
        var missing = view.focus && !focused || view.anchor && !anchor;
        if (missing) count.focus({ preventScroll: true });
        var top = missing ? window.scrollY + count.getBoundingClientRect().top - 160 : anchor ? window.scrollY + anchor.getBoundingClientRect().top - view.anchor.offset : view.y;
        window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
      }
      entries.get(list)?.save();
    },
    capture: function (list, sameQuery) {
      if (!sameQuery) return null;
      var active = document.activeElement, focusedCard = active && active.closest('[data-job-id],[data-business-id]');
      var action = list.contains(active) ? actionOf(active) : null;
      return {
        expanded: cards(list).filter(function (card) { return card.classList.contains('expanded'); }).map(function (card) { return { id: recordId(card), description: description(card) }; }),
        focus: action && focusedCard ? { id: recordId(focusedCard), action: action } : null
      };
    },
    restore: function (list, view) {
      if (!view) return false;
      var current = cards(list);
      current.forEach(function (card) { card.setAttribute('data-service-read-restored', ''); });
      view.expanded.forEach(function (saved) {
        var card = current.find(function (item) { return recordId(item) === saved.id; });
        if (!card || !unchanged(card, saved)) return;
        var toggle = card.querySelector('.card-detail-toggle');
        if (!toggle) return;
        var content = card.querySelector('.public-job-description,.opportunity-description');
        content.setAttribute('data-service-expanded-restored', '');
        toggle.addEventListener('click', function () { content.removeAttribute('data-service-expanded-restored'); }, { once: true });
        card.classList.add('expanded'); toggle.setAttribute('aria-expanded', 'true'); toggle.textContent = window.JXI18n ? window.JXI18n.t('收起详情') : '收起详情';
      });
      if (!view.focus) return false;
      var card = current.find(function (item) { return recordId(item) === view.focus.id; });
      var action = safeAction(view.focus.action);
      var target = card && action && (!view.focus.signature || unchanged(card, view.focus)) && card.querySelector(action.selector);
      if (!target || target.disabled || !target.getClientRects().length || target.closest('[hidden],[inert]') ||
          view.focus.action.href !== undefined && target.getAttribute('href') !== view.focus.action.href) return false;
      target.focus({ preventScroll: true }); return document.activeElement === target;
    }
  };
})();
