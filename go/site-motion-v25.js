/* Shared enhancement for the five service pages. Load as a classic head script.
   Navigation remains native; DOM/canvas work starts after parsing. */
(function () {
  'use strict';
  if (window.JXSiteMotionV25) return;

  var routes = ['/hotel', '/hotel/suppliers', '/mall', '/hotel/opportunities', '/hotel/talent'];
  function routeIndex(value) {
    try {
      var url = new URL(value, location.href);
      if (url.origin !== location.origin) return -1;
      return routes.indexOf(url.pathname.replace(/\/+$/, '') || '/');
    } catch (_) { return -1; }
  }
  function navigationKey(value) {
    try {
      var url = new URL(value, location.href);
      if (url.origin !== location.origin) return null;
      var path = url.pathname.replace(/\/+$/, '');
      if (path === '/hotel') return url.hash === '#procurementTools' ? 'tools' : 'home';
      if (path === '/hotel/suppliers') return 'suppliers';
      if (path === '/mall') return 'mall';
    } catch (_) {}
    return null;
  }
  if (routeIndex(location.href) < 0) return;

  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var forcedColors = window.matchMedia('(forced-colors: active)');
  var connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  var started = false, suspended = false, arrivalSeen = false, hasLeftDocument = false, pendingArrival = null;
  var nativeArrival = false;
  var nav = null, indicator = null, navObserver = null, navAnimation = null, resizeFrame = 0;
  var layer = null, lanes = [], sprite = null, spark = null, watch = null, viewportObserver = null, ambientResizeObserver = null;
  var inView = false, frame = 0, lastTime = 0, elapsed = 0, canvasUnavailable = false;
  var customModals = [], customModalOpen = false;
  var tau = Math.PI * 2;

  function optionalMotion() { return !reduced.matches && !(connection && connection.saveData); }
  function mediaListen(query, callback) {
    if (query.addEventListener) query.addEventListener('change', callback);
    else if (query.addListener) query.addListener(callback);
  }
  function ignore() {}

  function skipTransition(transition) {
    if (!transition) return;
    if (root.hasAttribute('data-public-transitions') && optionalMotion() && !customModalOpen && !root.hasAttribute('data-experience-modal')) return;
    if (transition.ready && transition.ready.catch) transition.ready.catch(ignore);
    try { transition.skipTransition(); } catch (_) { /* Native navigation is unaffected. */ }
  }
  function readArrival() {
    var activation = window.navigation && window.navigation.activation;
    var from = activation && activation.from && activation.from.url;
    var to = activation && activation.entry && activation.entry.url;
    if (activation) {
      if (activation.navigationType === 'reload') return null;
    } else {
      // Referrer describes the original load, not a later BFCache restoration.
      // With no activation metadata, animate only a known fresh navigation.
      var entries = window.performance && window.performance.getEntriesByType && window.performance.getEntriesByType('navigation');
      if (hasLeftDocument || !entries || !entries[0] || entries[0].type !== 'navigate') return null;
      from = document.referrer;
      to = location.href;
    }
    to = to || location.href;
    var before = routeIndex(from), after = routeIndex(to);
    if (before < 0 || after < 0 || before === after || after !== routeIndex(location.href)) return null;
    return { before: before, after: after, beforeKey: navigationKey(from), direction: after > before ? 1 : -1 };
  }
  function canIntroduce() {
    return optionalMotion() && !document.hidden && !suspended && !customModalOpen && !root.hasAttribute('data-experience-modal');
  }
  function visibleHeadingLeaves() {
    var selector = '.v3-hero h1, .v3-hero-description, .sp-hero h1, .sp-hero-description, #mallHeroTitle, #mallHeroSubtitle, .business-hero h1, .business-hero h1 + p, .talent-hero h1, .talent-hero h1 + p';
    var interactive = 'a[href], button, summary, input, select, textarea, [role="button"], [role="tab"], [contenteditable], [tabindex]';
    var header = document.querySelector('.site-header');
    var top = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
    var viewport = window.visualViewport;
    var bottom = Math.min(window.innerHeight, viewport && viewport.height ? (viewport.offsetTop || 0) + viewport.height : window.innerHeight);
    return Array.prototype.filter.call(document.querySelectorAll(selector), function (element) {
      if (element.closest('[hidden], [inert], [data-reveal], [data-site-reveal], ' + interactive) || element.querySelector(interactive)) return false;
      var bounds = element.getBoundingClientRect();
      if (!bounds.width || !bounds.height || bounds.bottom <= top || bounds.top >= bottom) return false;
      // Translate only these text leaves. Never move a control, a whole-page
      // wrapper, or anything whose positioning depends on a sticky/fixed scope.
      for (var parent = element; parent && parent !== document.body; parent = parent.parentElement) {
        var style = window.getComputedStyle(parent);
        if (style.position === 'sticky' || style.position === 'fixed' || style.visibility === 'hidden') return false;
      }
      return true;
    });
  }
  function introduceArrival() {
    if (!started || !pendingArrival) return;
    var journey = pendingArrival;
    pendingArrival = null;
    if (!canIntroduce()) return;
    animateNav(journey.beforeKey);
    if (nativeArrival) return;
    var experience = window.JXExperienceV3;
    if (experience && typeof experience.animateIn === 'function') {
      var headings = visibleHeadingLeaves();
      if (headings.length) experience.animateIn(headings, { axis: 'x', direction: journey.direction, duration: 320, distance: 12, stagger: 0 });
    }
  }
  function revealPage(event) {
    // Defensive fallback for an older stylesheet in a restored document. No
    // captured content, pointer interception, or business-action replay is used.
    nativeArrival = !!(event && event.viewTransition && root.hasAttribute('data-public-transitions') && optionalMotion());
    skipTransition(event && event.viewTransition);
    if (arrivalSeen) return;
    suspended = false;
    arrivalSeen = true;
    root.removeAttribute('data-site-travel');
    pendingArrival = readArrival();
    if (pendingArrival) {
      root.setAttribute('data-site-travel', pendingArrival.direction > 0 ? 'forward' : 'backward');
      introduceArrival();
    }
  }
  window.addEventListener('pageswap', function (event) { skipTransition(event.viewTransition); });
  window.addEventListener('pagereveal', revealPage);

  function activeLink() {
    return nav && nav.querySelector('.site-nav-link[aria-current="page"]');
  }
  function navGeometry(active) {
    if (!nav || !active || !active.offsetWidth || !nav.clientWidth) return null;
    var left, top;
    if (active.offsetParent === nav) {
      left = active.offsetLeft;
      top = active.offsetTop;
    } else {
      var a = active.getBoundingClientRect(), b = nav.getBoundingClientRect();
      left = a.left - b.left + nav.scrollLeft - nav.clientLeft;
      top = a.top - b.top + nav.scrollTop - nav.clientTop;
    }
    var inset = Math.min(12, active.offsetWidth * .16);
    return { width: Math.max(18, active.offsetWidth - inset * 2) + 'px', transform: 'translate3d(' + (left + inset) + 'px,' + (top + active.offsetHeight - 4) + 'px,0)' };
  }
  function stopNavAnimation() {
    if (!navAnimation) return;
    var animation = navAnimation;
    navAnimation = null;
    try { animation.cancel(); } catch (_) {}
  }
  function placeNav() {
    if (!nav || !indicator || !nav.isConnected || document.hidden) return;
    var geometry = navGeometry(activeLink());
    if (!geometry) {
      stopNavAnimation();
      nav.removeAttribute('data-site-nav-ready');
      return;
    }
    if (indicator.style.width !== geometry.width || indicator.style.transform !== geometry.transform) stopNavAnimation();
    indicator.style.width = geometry.width;
    indicator.style.transform = geometry.transform;
    nav.setAttribute('data-site-nav-ready', '');
  }
  function animateNav(before) {
    if (!before || !nav || !indicator || typeof indicator.animate !== 'function') return;
    var previous = nav.querySelector('.site-nav-link[data-site-key="' + before + '"]');
    var start = navGeometry(previous), end = navGeometry(activeLink());
    if (!start || !end) return;
    stopNavAnimation();
    try {
      var animation = indicator.animate([start, end], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' });
      navAnimation = animation;
      animation.finished.then(function () { if (navAnimation === animation) navAnimation = null; }, function () { if (navAnimation === animation) navAnimation = null; });
    } catch (_) { /* The indicator is already at its final, noninteractive position. */ }
  }
  function keepActiveNavVisible() {
    var active = activeLink();
    if (!active || !nav.clientWidth || active.offsetParent !== nav) return;
    var left = active.offsetLeft, right = left + active.offsetWidth;
    // Only move the horizontal nav strip, never the document or its saved scroll.
    if (left < nav.scrollLeft + 6) nav.scrollLeft = Math.max(0, left - 6);
    else if (right > nav.scrollLeft + nav.clientWidth - 6) nav.scrollLeft = right - nav.clientWidth + 6;
  }
  function setupNav() {
    var found = document.querySelector('.site-header .site-nav') || document.querySelector('.site-nav');
    if (!found) return;
    if (nav !== found) {
      stopNavAnimation();
      if (navObserver) navObserver.disconnect();
      nav = found;
      // Existing in-page tabs remain owned by experience-v3. Never add another
      // indicator to a nav that was deliberately configured as one of its tabs.
      if (nav.hasAttribute('data-motion-tabs')) return;
      indicator = nav.querySelector('.site-nav-indicator');
      if (!indicator) {
        indicator = document.createElement('span');
        indicator.className = 'site-nav-indicator';
        indicator.setAttribute('aria-hidden', 'true');
        nav.appendChild(indicator);
      }
      if ('ResizeObserver' in window) {
        navObserver = new ResizeObserver(queueLayout);
        navObserver.observe(nav);
        Array.prototype.forEach.call(nav.querySelectorAll('.site-nav-link'), function (link) { navObserver.observe(link); });
      }
      keepActiveNavVisible();
    }
    placeNav();
  }
  function enhanceContent() {
    var experience = window.JXExperienceV3;
    if (!experience || typeof experience.refresh !== 'function') return;
    Array.prototype.forEach.call(document.querySelectorAll('.site-nav-link'), function (link) {
      link.setAttribute('data-motion-press', '');
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-site-reveal]'), function (element) {
      if (element.hasAttribute('data-reveal') || element.parentElement && element.parentElement.closest('[data-reveal], [data-site-reveal]')) return;
      element.setAttribute('data-reveal', '');
    });
    experience.refresh(document);
  }

  function makeSprite(withSpark) {
    var image = document.createElement('canvas');
    image.width = image.height = 48;
    var context;
    try { context = image.getContext('2d'); } catch (_) { return null; }
    if (!context) return null;
    var glow = context.createRadialGradient(24, 24, 0, 24, 24, 22);
    glow.addColorStop(0, 'rgba(255,245,216,.98)');
    glow.addColorStop(.075, 'rgba(209,164,88,.94)');
    glow.addColorStop(.22, 'rgba(220,179,113,.46)');
    glow.addColorStop(.58, 'rgba(233,201,146,.13)');
    glow.addColorStop(1, 'rgba(233,201,146,0)');
    context.fillStyle = glow;
    context.fillRect(0, 0, 48, 48);
    if (withSpark) {
      context.strokeStyle = 'rgba(230,192,128,.58)';
      context.lineWidth = .75;
      context.beginPath();
      context.moveTo(24, 16); context.lineTo(24, 32);
      context.moveTo(19, 24); context.lineTo(29, 24);
      context.stroke();
    }
    return image;
  }
  function particle(index, count) {
    return {
      x: .08 + Math.random() * .78,
      y: (index + Math.random()) / count,
      speed: 8 + Math.random() * 13,
      drift: 3 + Math.random() * 7,
      phase: Math.random() * tau,
      size: 11 + Math.random() * 16,
      alpha: .35 + Math.random() * .38,
      spark: index % 5 === 0
    };
  }
  function resizeAmbient() {
    if (!layer || document.hidden) return;
    var header = document.querySelector('.site-header');
    var top = header ? Math.max(0, Math.min(200, header.getBoundingClientRect().height)) : 80;
    layer.style.setProperty('--site-ambient-top', top + 'px');
    var ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    var count = window.innerWidth < 760 ? 8 : 14;
    lanes.forEach(function (lane) {
      var box = lane.canvas.getBoundingClientRect();
      var width = Math.max(1, Math.round(box.width));
      var height = Math.max(1, Math.round(box.height));
      if (lane.width !== width || lane.height !== height || lane.ratio !== ratio) {
        lane.width = width; lane.height = height; lane.ratio = ratio;
        lane.canvas.width = Math.ceil(width * ratio);
        lane.canvas.height = Math.ceil(height * ratio);
        lane.context.setTransform(ratio, 0, 0, ratio, 0, 0);
      }
      if (lane.particles.length !== count) {
        lane.particles = Array.from({ length: count }, function (_, index) { return particle(index, count); });
      }
    });
  }
  function drawAmbient(now) {
    frame = 0;
    if (!canRunAmbient()) { stopAmbient(); return; }
    var delta = lastTime ? Math.min((now - lastTime) / 1000, .045) : 0;
    lastTime = now; elapsed += delta;
    lanes.forEach(function (lane) {
      var context = lane.context, width = lane.width, height = lane.height;
      context.clearRect(0, 0, width, height);
      lane.particles.forEach(function (point) {
        point.y -= point.speed * delta / Math.max(height, 1);
        if (point.y < -.05) point.y += 1.1;
        var x = point.x * width + Math.sin(elapsed * .28 + point.phase) * point.drift;
        if (lane.side === 'right') x = width - x;
        var y = point.y * height;
        var edgeFade = Math.min(1, Math.max(0, y / 64), Math.max(0, (height - y) / 72));
        // Slow variation in brightness; no flashing or cursor-chasing canvas.
        context.globalAlpha = point.alpha * edgeFade * (.78 + Math.sin(elapsed * .7 + point.phase) * .16);
        context.drawImage(point.spark ? spark : sprite, x - point.size / 2, y - point.size / 2, point.size, point.size);
      });
      context.globalAlpha = 1;
    });
    frame = requestAnimationFrame(drawAmbient);
  }
  function readCustomModalState() {
    customModalOpen = customModals.some(function (record) {
      return record.attribute === 'hidden' ? !record.element.hasAttribute('hidden') : record.element.getAttribute(record.attribute) === 'false';
    });
  }
  function observeCustomModals() {
    // These existing custom dialogs expose state without native :modal. Observe
    // only their own open/closed attribute, never the body or their form contents.
    [['sheet', 'aria-hidden'], ['inquiryModal', 'hidden']].forEach(function (entry) {
      var element = document.getElementById(entry[0]);
      if (element) customModals.push({ element: element, attribute: entry[1] });
    });
    if (!customModals.length) return;
    readCustomModalState();
    if ('MutationObserver' in window) {
      var observer = new MutationObserver(function () { readCustomModalState(); syncAmbient(); });
      customModals.forEach(function (record) {
        observer.observe(record.element, { attributes: true, attributeFilter: [record.attribute] });
      });
    }
  }
  function canRunAmbient() {
    return !!layer && inView && !suspended && !document.hidden && !customModalOpen && optionalMotion() && !forcedColors.matches &&
      !root.hasAttribute('data-experience-modal') && root.getAttribute('data-keyboard-open') !== 'true';
  }
  function stopAmbient() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0; lastTime = 0;
    if (layer) layer.removeAttribute('data-site-ambient-running');
  }
  function syncAmbient() {
    if (!canIntroduce()) stopNavAnimation();
    if (!started) return;
    if (!layer && optionalMotion() && !forcedColors.matches && !document.hidden && !canvasUnavailable) setupAmbient();
    if (!canRunAmbient()) { stopAmbient(); return; }
    layer.setAttribute('data-site-ambient-running', '');
    if (!frame) frame = requestAnimationFrame(drawAmbient);
  }
  function setupAmbient() {
    if (window.JXAtmosphereV30) return;
    // Without an intersection observer, leave this optional decoration absent.
    // No scroll poller or fallback timer is necessary to use the actual website.
    if (!('IntersectionObserver' in window) || !document.body) return;
    sprite = makeSprite(false); spark = makeSprite(true);
    if (!sprite || !spark) { canvasUnavailable = true; return; }
    layer = document.createElement('div');
    layer.setAttribute('data-site-ambient', '');
    layer.setAttribute('aria-hidden', 'true');
    layer.inert = true;
    ['left', 'right'].forEach(function (side) {
      var canvas = document.createElement('canvas');
      canvas.className = 'site-ambient-canvas site-ambient-' + side;
      canvas.setAttribute('aria-hidden', 'true');
      var context;
      try { context = canvas.getContext('2d', { alpha: true }); } catch (_) { context = null; }
      if (!context) { canvasUnavailable = true; return; }
      layer.appendChild(canvas);
      lanes.push({ canvas: canvas, context: context, side: side, width: 0, height: 0, ratio: 0, particles: [] });
    });
    if (canvasUnavailable) { layer = null; lanes = []; return; }
    document.body.appendChild(layer);
    // Mobile browser chrome and dynamic header height can resize a fixed layer
    // without a layout-viewport resize. Observe its actual box, not a timer.
    if ('ResizeObserver' in window) {
      ambientResizeObserver = new ResizeObserver(queueLayout);
      ambientResizeObserver.observe(layer);
    }
    watch = document.querySelector('[data-site-ambient-zone]');
    if (!watch) {
      watch = document.createElement('span');
      watch.className = 'site-ambient-watch';
      watch.setAttribute('aria-hidden', 'true');
      document.body.appendChild(watch);
    }
    viewportObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { if (entry.target === watch) inView = entry.isIntersecting; });
      syncAmbient();
    }, { threshold: 0 });
    viewportObserver.observe(watch);
    resizeAmbient();
  }

  function queueLayout() {
    if (resizeFrame || document.hidden || suspended) return;
    resizeFrame = requestAnimationFrame(function () {
      resizeFrame = 0;
      placeNav();
      resizeAmbient();
      syncAmbient();
    });
  }
  function syncPreferences() {
    readCustomModalState();
    root.setAttribute('data-site-motion', optionalMotion() ? 'on' : 'off');
    if (!canIntroduce()) stopNavAnimation();
    if (document.hidden) {
      if (resizeFrame) cancelAnimationFrame(resizeFrame);
      resizeFrame = 0;
    }
    syncAmbient();
    if (!document.hidden && started) queueLayout();
  }
  function boot() {
    if (started || !document.body || !document.body.hasAttribute('data-site-page')) return;
    started = true;
    observeCustomModals();
    setupNav();
    enhanceContent();
    syncPreferences();
    introduceArrival();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueLayout, ignore);
    if ('MutationObserver' in window) {
      new MutationObserver(syncAmbient).observe(root, { attributes: true, attributeFilter: ['data-experience-modal', 'data-keyboard-open'] });
    }
  }

  mediaListen(reduced, syncPreferences);
  mediaListen(forcedColors, syncPreferences);
  if (connection && connection.addEventListener) connection.addEventListener('change', syncPreferences);
  document.addEventListener('visibilitychange', syncPreferences);
  window.addEventListener('resize', queueLayout, { passive: true });
  window.addEventListener('orientationchange', queueLayout, { passive: true });
  if (window.visualViewport && window.visualViewport.addEventListener) window.visualViewport.addEventListener('resize', queueLayout, { passive: true });
  window.addEventListener('pagehide', function () {
    suspended = true;
    hasLeftDocument = true;
    arrivalSeen = false;
    pendingArrival = null;
    stopNavAnimation();
    if (resizeFrame) cancelAnimationFrame(resizeFrame);
    resizeFrame = 0;
    stopAmbient();
  });
  window.addEventListener('pageshow', function () {
    suspended = false;
    setupNav();
    syncPreferences();
    revealPage();
  });
  window.JXSiteMotionV25 = { version: 27, refresh: function () { setupNav(); enhanceContent(); queueLayout(); } };
  syncPreferences();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
