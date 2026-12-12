/** One animation clock for Lenis, scroll stories and the ambient canvas. */
(function () {
  'use strict';
  if (window.JXMotionV32 || !window.gsap || !window.ScrollTrigger || !window.Lenis) return;
  var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger, Lenis = window.Lenis;
  var subscribers = new Set(), media = null, engine = null, ticking = false, destroyed = false, suspended = false;
  var queuedRefresh = false, refreshTimer = 0, lastTick = 0, context = null, readyAnnounced = false;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var touch = window.matchMedia('(pointer: coarse)');
  var root = document.documentElement;
  gsap.registerPlugin(ScrollTrigger);
  gsap.ticker.lagSmoothing(0);
  ScrollTrigger.config({ ignoreMobileResize: true, limitCallbacks: true });

  function dispatch(name) { document.dispatchEvent(new CustomEvent(name, { detail: api, bubbles: true })); }
  function tick(seconds, delta) {
    if (destroyed || suspended || document.hidden) return;
    var milliseconds = seconds * 1000;
    if (engine) engine.raf(milliseconds);
    var elapsed = Math.min(64, Math.max(0, Number(delta) || (lastTick ? milliseconds - lastTick : 16.667)));
    lastTick = milliseconds;
    subscribers.forEach(function (callback) {
      try { callback(milliseconds, elapsed); } catch (error) {
        // A failed decorative subscriber must not disable scrolling or the other canvases.
        subscribers.delete(callback);
        if (window.console && console.error) console.error('Motion subscriber stopped:', error);
      }
    });
  }
  function attachTicker() {
    if (ticking || destroyed || suspended || document.hidden) return;
    lastTick = 0; ticking = true; gsap.ticker.add(tick);
  }
  function detachTicker() { if (ticking) gsap.ticker.remove(tick); ticking = false; lastTick = 0; }
  function prevent(node) {
    return !!(node && node.closest && node.closest('[data-lenis-prevent],dialog,[aria-modal="true"],textarea,select,[contenteditable="true"],.site-mobile-nav'));
  }
  function refresh() {
    if (destroyed || suspended || document.hidden) { queuedRefresh = true; return; }
    queuedRefresh = false;
    if (engine) engine.resize();
    ScrollTrigger.refresh();
  }
  function refreshSoon() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(function () { refreshTimer = 0; refresh(); }, 80);
  }
  function setUp() {
    if (destroyed || suspended || media) return;
    context = gsap.context(function () {}, document.body);
    media = gsap.matchMedia();
    media.add({ desktop: '(min-width: 761px) and (pointer: fine)', touch: '(pointer: coarse), (max-width: 760px)', reduced: '(prefers-reduced-motion: reduce)' }, function (mediaContext) {
      var conditions = mediaContext.conditions;
      engine = new Lenis({
        autoRaf: false,
        autoResize: true,
        smoothWheel: !conditions.reduced && !conditions.touch,
        syncTouch: false,
        // Apply the reference damping once in the shared scroll clock.
        // Scene playheads stay linear so a second lag cannot create a tail dead zone.
        lerp: conditions.reduced ? 1 : .095,
        wheelMultiplier: 1,
        touchMultiplier: 1,
        anchors: false,
        overscroll: true,
        prevent: prevent
      });
      engine.on('scroll', ScrollTrigger.update);
      root.dataset.motionClock = 'gsap';
      root.dataset.motionInput = conditions.touch ? 'touch' : 'desktop';
      attachTicker();
      if (!readyAnnounced) { readyAnnounced = true; dispatch('jx:motionready'); }
      return function () {
        if (engine) { engine.off('scroll', ScrollTrigger.update); engine.destroy(); engine = null; }
      };
    });
  }
  function tearDown(permanent) {
    detachTicker(); clearTimeout(refreshTimer); refreshTimer = 0;
    readyAnnounced = false; dispatch('jx:motiondestroy');
    if (media) { media.revert(); media = null; }
    if (context) { context.revert(); context = null; }
    if (engine) { engine.destroy(); engine = null; }
    root.removeAttribute('data-motion-clock'); root.removeAttribute('data-motion-input');
    if (permanent) subscribers.clear();
  }
  function scrollTo(target, options) {
    options = Object.assign({}, options || {});
    if (reduced.matches) options.immediate = true;
    if (engine && !suspended) { engine.scrollTo(target, options); return; }
    var element = typeof target === 'string' ? document.querySelector(target) : target;
    var y = typeof element === 'number' ? element : element && element.getBoundingClientRect ? element.getBoundingClientRect().top + window.scrollY : 0;
    window.scrollTo({ top: Math.max(0, y + (options.offset || 0)), behavior: options.immediate || reduced.matches ? 'instant' : 'smooth' });
    if (options.onComplete) options.onComplete();
  }
  function anchor(event) {
    if (event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var link = event.target.closest && event.target.closest('a[href]');
    if (!link || link.hasAttribute('download') || link.target === '_blank' || link.matches('[data-story-jump],[data-lenis-ignore]') || link.closest('dialog,[aria-modal="true"]')) return;
    var destination;
    try { destination = new URL(link.href, location.href); } catch (_) { return; }
    if (!destination.hash || destination.origin !== location.origin || destination.pathname !== location.pathname || destination.search !== location.search) return;
    var target;
    try { target = document.getElementById(decodeURIComponent(destination.hash.slice(1))); } catch (_) { return; }
    if (!target || target.closest('dialog,[role="tablist"]')) return;
    event.preventDefault();
    var header = document.querySelector('.site-header');
    var inset = header ? header.getBoundingClientRect().height : 80;
    if (!target.matches('a[href],button,input,select,textarea,[tabindex]')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    scrollTo(target, { offset: -inset - 24, duration: .85 });
    try { history.pushState(history.state, '', destination.hash); } catch (_) {}
  }
  function visibility() {
    if (document.hidden) { detachTicker(); if (engine && engine.isScrolling) engine.scrollTo(window.scrollY, { immediate: true }); }
    else { attachTicker(); if (queuedRefresh) refreshSoon(); }
  }
  function hide() { suspended = true; tearDown(false); }
  function show() { suspended = false; setUp(); refreshSoon(); }
  function language() {
    // Text is committed once by the language store. Reflow waits for the
    // powder mask to clear; its completion event avoids an arbitrary extra lag.
    clearTimeout(refreshTimer);
    function afterDust() {
      refreshTimer = 0;
      if (destroyed || suspended) return;
      if (root.hasAttribute('data-language-dust-running')) {
        refreshTimer = setTimeout(afterDust, 120); return;
      }
      refresh();
    }
    refreshTimer = setTimeout(afterDust, 300);
  }
  function morphEnded() {
    // A rapid reverse may already have started the next powder transaction.
    if (root.hasAttribute('data-language-dust-running') || destroyed || suspended) return;
    clearTimeout(refreshTimer); refreshTimer = 0; refresh();
  }
  var api = {
    gsap: gsap, ScrollTrigger: ScrollTrigger,
    get lenis() { return engine; },
    addFrame: function (callback) {
      if (typeof callback !== 'function' || destroyed) return function () {};
      subscribers.add(callback); attachTicker();
      return function () { subscribers.delete(callback); };
    },
    scrollTo: scrollTo,
    refresh: refresh,
    destroy: function () {
      if (destroyed) return;
      destroyed = true; tearDown(true);
      if (window.JXMotionV32 === api) delete window.JXMotionV32;
      document.removeEventListener('visibilitychange', visibility);
      document.removeEventListener('jx:languagechange', language);
      document.removeEventListener('jx:languagemorphend', morphEnded);
      window.removeEventListener('click', anchor);
      window.removeEventListener('pagehide', hide); window.removeEventListener('pageshow', show);
    }
  };
  window.JXMotionV32 = api;
  document.addEventListener('visibilitychange', visibility);
  document.addEventListener('jx:languagechange', language);
  document.addEventListener('jx:languagemorphend', morphEnded);
  // Window bubbling lets page-level dialog/history/focus handlers act first.
  window.addEventListener('click', anchor);
  window.addEventListener('pagehide', hide); window.addEventListener('pageshow', show);
  setUp();
})();
