(function () {
  'use strict';
  if (window.JXExperienceV3) return;

  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  var connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  var cards = new Map(), tabs = new Map(), seenReveals = new WeakSet(), pendingReveals = new Set();
  var animationChannels = new WeakMap(), animations = new Set(), scanRoots = new Set(), tabQueue = new Set();
  var hero = null, activeCard = null, lastPointer = null;
  var cardFrame = 0, scanFrame = 0, tabFrame = 0;
  var pointerInteraction = null, interactionTimer = 0, heldEntries = new Set(), cardQuietUntil = 0, modalRoot = null;
  var pressed = null, pressedPointer = null, pressedKey = null, started = false;
  var maxCards = 6, ease = 'cubic-bezier(.22,1,.36,1)';
  var tabSelector = '[data-motion-tabs], .h-tabs, .s2-tabs';
  var pressSelector = [
    '[data-motion-press]', '.v3-button', '.v3-btn', '.v3-icon-button', '.v3-close', '.v3-plan-button', '.v3-service-card',
    '.v3-track-controls > button', '.v3-mobile-dock > button', '[data-stage-pick]', '[data-stage]',
    '[data-plan-category]', '[data-lead-cat]', '[data-add-product]', '[data-open-plan]', '[data-quick-add]',
    '[data-cart-minus]', '[data-cart-plus]', '#roomMinus', '#roomPlus',
    '.h-button', '.h-icon-button', '.h-search-submit', '.h-lead-cats > button', '.s2-btn', '.s2-identitycard',
    '[data-toggle-password]', '.site-qr-close', '.site-qr-actions > a', '.site-qr-actions > button',
    '[data-motion-tabs] > button', '[data-motion-tabs] > [role="tab"]', '.h-tabs > button', '.s2-tabs > button',
    '.mall-page .tb-btn', '.mall-page .scene-card', '.mall-page .cat-chip', '.mall-page .applied-chip',
    '.mall-page .clear-filter', '.mall-page .search-clear', '.mall-page .g-add', '.mall-page .cb-go',
    '.mall-page .btn-main', '.mall-page .btn-text', '.mall-page .sh-close', '.mall-page .d-qty > button',
    '.mall-page .c-qty > button', '.mall-page .sheet-tabs > button', '.mall-page .image-reader button'
  ].join(', ');
  var interactiveSelector = 'a[href], button, summary, input, select, textarea, [role="button"], [role="tab"], ' + pressSelector;
  // site-v2 already owns pointer ink for these controls. Keyboard ink is still ours.
  var legacyInkSelector = '.h-button,.h-search-submit,.h-icon-button,.h-tabs button,.h-lead-cats button,.wp-button,.site-qr-actions button,.auth-submit';
  var activeTabSelector = 'button.active, button.is-active, [role="tab"].active, [role="tab"].is-active, [aria-selected="true"], [aria-pressed="true"], [aria-current="page"], [aria-current="location"]';
  var decorationSelector = '.experience-v3-glow, .experience-v3-tab-highlight, .experience-v4-ink, .site-feedback-ring';

  function saveData() { return !!(connection && connection.saveData); }
  function canAnimate() { return !reduced.matches && !saveData() && !document.hidden; }
  function canMove() { return canAnimate() && finePointer.matches; }
  function clamp(value, fallback, min, max) {
    value = Number(value);
    return Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
  }
  function forMatches(scope, selector, callback) {
    if (!scope || (scope.nodeType !== 1 && scope.nodeType !== 9)) return;
    if (scope.nodeType === 1 && scope.matches(selector)) callback(scope);
    Array.prototype.forEach.call(scope.querySelectorAll(selector), callback);
  }

  // Each channel is interruptible; application logic never waits for motion.
  // No final inline style is retained after completion or cancellation.
  function animate(el, keyframes, options, channel, cleanup, owner) {
    owner = owner || el;
    var channels = animationChannels.get(owner);
    if (channels && channels.has(channel)) channels.get(channel).cancel();
    if (blocked(el) || !canAnimate() || typeof el.animate !== 'function') {
      if (cleanup) cleanup();
      return null;
    }
    if (!channels) { channels = new Map(); animationChannels.set(owner, channels); }
    var animation;
    try { animation = el.animate(keyframes, options); }
    catch (error) { if (cleanup) cleanup(); return null; }
    var done = false;
    var record = { el: el, animation: animation, channel: channel, cancel: function () { animation.cancel(); finish(); } };
    function finish() {
      if (done) return;
      done = true;
      animations.delete(record);
      heldEntries.delete(record);
      if (channels.get(channel) === record) channels.delete(channel);
      if (cleanup) cleanup();
    }
    channels.set(channel, record);
    animations.add(record);
    holdEntry(record);
    animation.finished.then(finish, finish);
    return animation;
  }
  function cancelAnimations() {
    Array.from(animations).forEach(function (record) { record.cancel(); });
  }
  function cancelChannel(owner, channel) {
    var channels = animationChannels.get(owner);
    if (channels && channels.has(channel)) channels.get(channel).cancel();
  }
  function currentFrame(el, fallback) {
    // Copy values before cancelling: getComputedStyle is live, and cancelling
    // the old effect would otherwise replace its current frame with base CSS.
    var frame = Object.assign({}, fallback), style;
    try { style = getComputedStyle(el); } catch (_) { return frame; }
    Object.keys(frame).forEach(function (property) {
      var value = style[property];
      if (value === 'none') {
        if (property === 'translate') frame[property] = '0 0';
        if (property === 'scale') frame[property] = 1;
      } else if (value !== undefined && value !== '') frame[property] = value;
    });
    return frame;
  }
  function continuingFrame(el, channel, fallback) {
    var channels = animationChannels.get(el);
    // A reveal may arrive after pointerdown. Pause from the displayed position,
    // not a fresh offset that would move the already-held target before freezing.
    var heldEntry = channel === 'entry' && pointerInteraction && el.contains(pointerInteraction.target);
    // Enter can confirm before keyup; continue the CSS press already on screen.
    var heldFeedback = channel === 'feedback' && pressed === el;
    return canAnimate() && !blocked(el) && (heldEntry || heldFeedback || channels && channels.has(channel))
      ? currentFrame(el, fallback) : fallback;
  }
  function blocked(el) {
    return !el || !el.isConnected || !!el.closest('[hidden], [inert], dialog:not([open])') ||
      !!(modalRoot && modalRoot.isConnected && modalRoot.open && !modalRoot.contains(el));
  }
  function unavailable(el) {
    return blocked(el) || el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true' || el.getAttribute('aria-busy') === 'true';
  }
  function cancelWithin(scope) {
    Array.from(animations).forEach(function (record) {
      if (scope === record.el || scope.contains(record.el)) record.cancel();
    });
  }
  function holdEntry(record) {
    if (!pointerInteraction || record.channel !== 'entry' || !record.el.contains(pointerInteraction.target)) return;
    var animation = record.animation;
    if (heldEntries.has(record) || typeof animation.pause !== 'function' || typeof animation.play !== 'function' ||
      animation.playState === 'paused' || animation.playState === 'finished' || animation.playState === 'idle') return;
    try { animation.pause(); heldEntries.add(record); } catch (_) { /* Older Web Animations implementations keep their normal fallback. */ }
  }
  function releaseInteraction(cancel) {
    if (interactionTimer) clearTimeout(interactionTimer);
    interactionTimer = 0; pointerInteraction = null;
    Array.from(heldEntries).forEach(function (record) {
      heldEntries.delete(record);
      if (!animations.has(record)) return;
      if (cancel || !canAnimate() || blocked(record.el)) record.cancel();
      else { try { record.animation.play(); } catch (_) { record.cancel(); } }
    });
  }
  function beginInteraction(event) {
    if (event.button !== 0 || event.isPrimary === false) return;
    releaseInteraction(false);
    var target = event.target instanceof Element ? event.target.closest(interactiveSelector) : null;
    if (unavailable(target) || !canAnimate()) return;
    pointerInteraction = { target: target, pointerId: event.pointerId, released: false };
    // Pause at the displayed frame. Finishing here would itself move the hit box.
    animations.forEach(holdEntry);
    if (activeCard && activeCard.contains(target) && cardFrame) { cancelAnimationFrame(cardFrame); cardFrame = 0; }
  }
  function endInteraction(event) {
    if (!pointerInteraction || pointerInteraction.pointerId !== event.pointerId) return;
    if (event.type === 'pointercancel') { releaseInteraction(false); return; }
    if (pointerInteraction.released) return;
    pointerInteraction.released = true;
    // Keep the target still until click's target has been determined. A cancelled
    // click, drag, or browser gesture must not leave a reveal paused indefinitely.
    if (heldEntries.size) interactionTimer = setTimeout(function () { releaseInteraction(false); }, 480);
    else releaseInteraction(false);
  }
  function settleFocusedEntry(target) {
    if (!(target instanceof Element) || unavailable(target) || (pointerInteraction && pointerInteraction.target.contains(target))) return;
    Array.from(animations).forEach(function (record) {
      if (record.channel === 'entry' && record.el.contains(target)) record.cancel();
    });
  }
  function syncModal() {
    var previous = modalRoot, next = null, focusedModal = null, focused = document.activeElement;
    Array.prototype.forEach.call(document.querySelectorAll('dialog[open]'), function (dialog) {
      // show() is non-modal. The UA's showModal() blocking does not add [inert].
      try {
        if (!dialog.open || !dialog.matches(':modal')) return;
        next = dialog;
        if (dialog.contains(focused) && (!focusedModal || focusedModal.contains(dialog))) focusedModal = dialog;
      } catch (_) {}
    });
    modalRoot = focusedModal || next;
    root.toggleAttribute('data-experience-modal', !!modalRoot);
    // Resize or content updates can retire a background indicator while blocked.
    // Both entering and leaving a modal must refresh every affected tab bar.
    if (previous !== modalRoot) tabs.forEach(function (record, bar) { queueTab(bar); });
    if (pointerInteraction && unavailable(pointerInteraction.target)) releaseInteraction(true);
    if (pressed && unavailable(pressed)) clearPress();
    if (activeCard && blocked(activeCard)) resetCard();
    Array.from(animations).forEach(function (record) { if (blocked(record.el)) record.cancel(); });
  }
  function animateIn(targets, options) {
    options = options || {};
    var elements = targets instanceof Element ? [targets] : Array.prototype.slice.call(targets || []);
    var scrollProfile = options.profile === 'scroll';
    var limit = scrollProfile ? 560 : 460;
    var duration = clamp(options.duration, scrollProfile ? 480 : 300, scrollProfile ? 480 : 120, limit);
    var distance = clamp(options.distance, scrollProfile ? 20 : 8, 0, scrollProfile ? 22 : 12);
    var stagger = clamp(options.stagger, scrollProfile ? 18 : 20, 0, scrollProfile ? 20 : 35);
    var horizontal = options.axis === 'x', direction = options.direction === -1 ? -1 : 1;
    var entryTranslate = horizontal ? (direction * distance) + 'px 0' : '0 ' + distance + 'px';
    return elements.slice(0, 12).map(function (el, index) {
      if (!(el instanceof Element)) return null;
      // Slightly varied finish times, with no invisible waiting period.
      var start = continuingFrame(el, 'entry', { opacity: scrollProfile ? .4 : .68, translate: entryTranslate });
      return animate(el,
        [start, { opacity: 1, translate: '0 0' }],
        { duration: Math.min(limit, duration + Math.min(index, 4) * stagger), easing: ease }, 'entry');
    }).filter(Boolean);
  }
  function pulse(el) {
    if (!(el instanceof Element)) return null;
    var start = continuingFrame(el, 'feedback', { scale: 1 });
    return animate(el, [start, { scale: 1.045, offset: .35 }, { scale: 1 }],
      { duration: 280, easing: ease }, 'feedback');
  }

  function resetCard() {
    if (cardFrame) cancelAnimationFrame(cardFrame);
    cardFrame = 0;
    lastPointer = null;
    if (!activeCard) return;
    activeCard.removeAttribute('data-motion-active');
    activeCard.style.removeProperty('--experience-rx');
    activeCard.style.removeProperty('--experience-ry');
    activeCard.style.removeProperty('--experience-lift');
    activeCard = null;
  }
  function paintCard() {
    cardFrame = 0;
    if (!activeCard || !lastPointer || !canMove() || blocked(activeCard) || Date.now() < cardQuietUntil) { resetCard(); return; }
    if (pointerInteraction && activeCard.contains(pointerInteraction.target)) return;
    var box = activeCard.getBoundingClientRect();
    if (!box.width || !box.height) { resetCard(); return; }
    var x = Math.max(0, Math.min(box.width, lastPointer.x - box.left));
    var y = Math.max(0, Math.min(box.height, lastPointer.y - box.top));
    activeCard.style.setProperty('--experience-rx', ((.5 - y / box.height) * 3.6).toFixed(2) + 'deg');
    activeCard.style.setProperty('--experience-ry', ((x / box.width - .5) * 3.6).toFixed(2) + 'deg');
    activeCard.style.setProperty('--experience-mx', x.toFixed(1) + 'px');
    activeCard.style.setProperty('--experience-my', y.toFixed(1) + 'px');
    activeCard.style.setProperty('--experience-lift', '-2px');
  }
  function bindCard(el) {
    if (cards.has(el) || cards.size >= maxCards || /^(IMG|INPUT|TEXTAREA|SELECT|SVG)$/.test(el.tagName)) return;
    var glow = document.createElement('span');
    glow.className = 'experience-v3-glow';
    glow.setAttribute('aria-hidden', 'true');
    el.appendChild(glow);
    el.setAttribute('data-motion-ready', '');
    function move(event) {
      if (!canMove() || event.pointerType === 'touch' || event.buttons || blocked(el) || Date.now() < cardQuietUntil ||
        (pointerInteraction && el.contains(pointerInteraction.target))) return;
      if (activeCard !== el) { resetCard(); activeCard = el; el.setAttribute('data-motion-active', ''); }
      lastPointer = { x: event.clientX, y: event.clientY };
      if (!cardFrame) cardFrame = requestAnimationFrame(paintCard);
    }
    function leave() { if (activeCard === el) resetCard(); }
    el.addEventListener('pointerenter', move, { passive: true });
    el.addEventListener('pointermove', move, { passive: true });
    el.addEventListener('pointerleave', leave, { passive: true });
    el.addEventListener('pointercancel', leave, { passive: true });
    cards.set(el, { move: move, leave: leave, glow: glow });
  }
  function pruneCards() {
    cards.forEach(function (record, el) {
      if (el.isConnected && el.hasAttribute('data-motion-card')) return;
      if (activeCard === el) resetCard();
      el.removeEventListener('pointerenter', record.move);
      el.removeEventListener('pointermove', record.move);
      el.removeEventListener('pointerleave', record.leave);
      el.removeEventListener('pointercancel', record.leave);
      record.glow.remove();
      el.removeAttribute('data-motion-ready');
      cards.delete(el);
    });
  }

  function bindControl(el) { el.setAttribute('data-motion-control', ''); }
  function controlFor(event) {
    var target = event.target instanceof Element ? event.target.closest(pressSelector) : null;
    if (unavailable(target)) return null;
    bindControl(target);
    return target;
  }
  function ink(target, event) {
    if (!canAnimate() || (!pressedKey && target.matches(legacyInkSelector))) return;
    var rect = target.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (getComputedStyle(target).position === 'static') target.setAttribute('data-motion-ink-static', '');
    var x = pressedKey ? rect.width / 2 : clamp(event.clientX - rect.left, rect.width / 2, 0, rect.width);
    var y = pressedKey ? rect.height / 2 : clamp(event.clientY - rect.top, rect.height / 2, 0, rect.height);
    var size = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y)) * 2;
    var layer = document.createElement('span'), ring = document.createElement('span');
    layer.className = 'experience-v4-ink';
    layer.setAttribute('aria-hidden', 'true');
    ring.style.width = ring.style.height = size + 'px';
    ring.style.left = x - size / 2 + 'px';
    ring.style.top = y - size / 2 + 'px';
    layer.appendChild(ring);
    target.appendChild(layer);
    animate(ring,
      [{ opacity: .16, transform: 'scale(.12)' }, { opacity: 0, transform: 'scale(1)' }],
      { duration: 380, easing: ease }, 'ink', function () { layer.remove(); }, target);
  }
  function clearPress(cancelMotion) {
    if (pressed) {
      pressed.removeAttribute('data-motion-pressed');
      pressed.removeAttribute('data-motion-press-steady');
      if (cancelMotion !== false) { cancelChannel(pressed, 'ink'); cancelChannel(pressed, 'feedback'); }
    }
    pressed = null; pressedPointer = null; pressedKey = null;
  }
  function finishPress() {
    var target = pressed;
    var steady = target && target.hasAttribute('data-motion-press-steady');
    var channels = target && animationChannels.get(target), feedback = channels && channels.get('feedback');
    // Enter can activate a button before keyup. Preserve the business response
    // started during this press instead of replacing it with a smaller release.
    var confirming = feedback && feedback.animation.playState !== 'finished' && feedback.animation.playState !== 'idle';
    var start = target && !confirming && canAnimate() && !unavailable(target) ? currentFrame(target, { scale: .982 }) : { scale: .982 };
    clearPress(false);
    if (unavailable(target)) { if (target) cancelChannel(target, 'ink'); return; }
    if (steady || confirming) return;
    // A small release response follows a completed press, never cancellation.
    animate(target, [start, { scale: 1.008, offset: .55 }, { scale: 1 }],
      { duration: 220, easing: ease }, 'feedback');
  }
  function press(event) {
    if (event.button !== 0 || event.isPrimary === false) return;
    var target = controlFor(event);
    if (!target) return;
    clearPress();
    cancelChannel(target, 'feedback');
    pressed = target;
    pressedPointer = event.pointerId;
    if (canAnimate() && event.pointerType !== 'touch') {
      var rect = target.getBoundingClientRect(), x = event.clientX - rect.left, y = event.clientY - rect.top;
      var edgeX = Math.max(2, rect.width * .025), edgeY = Math.max(2, rect.height * .025);
      if (x < edgeX || x > rect.width - edgeX || y < edgeY || y > rect.height - edgeY) target.setAttribute('data-motion-press-steady', '');
    }
    target.setAttribute('data-motion-pressed', '');
    ink(target, event);
  }
  function releasePress(event) {
    if (pressedPointer !== event.pointerId) return;
    if (event.type === 'pointercancel') clearPress();
    else finishPress();
  }
  function keyPress(event) {
    if (event.repeat || event.defaultPrevented || (event.key !== 'Enter' && event.key !== ' ')) return;
    var target = controlFor(event);
    if (!target || (event.key === ' ' && !target.matches('button, [role="button"], [role="tab"], summary'))) return;
    settleFocusedEntry(target);
    clearPress();
    cancelChannel(target, 'feedback');
    pressed = target; pressedKey = event.key;
    target.setAttribute('data-motion-pressed', '');
    ink(target, event);
  }

  var revealObserver = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    var visible = [], scrollVisible = [];
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      // An already-queued observer entry can arrive after unobserve/pruning,
      // including after its hook is removed or its element is re-rendered.
      if (!pendingReveals.has(entry.target)) return;
      revealObserver.unobserve(entry.target);
      pendingReveals.delete(entry.target);
      if (!entry.target.isConnected || !entry.target.hasAttribute('data-reveal') || entry.target.getAttribute('data-reveal') === 'none') { seenReveals.delete(entry.target); return; }
      if (blocked(entry.target)) return;
      var scrollProfile = entry.target.getAttribute('data-reveal') === 'scroll';
      // Decorative page-heading motion does not consume the card's first entry.
      // Never move a target that keyboard focus has already settled on.
      if (entry.target.contains(document.activeElement) && !(pointerInteraction && entry.target.contains(pointerInteraction.target))) return;
      (scrollProfile ? scrollVisible : visible).push(entry.target);
    });
    // animateIn deliberately caps each call at twelve. Observer batches can be
    // larger: dispatch every intersecting element without discarding the tail.
    for (var offset = 0; offset < visible.length; offset += 12) animateIn(visible.slice(offset, offset + 12), { duration: 320, distance: 10, stagger: 20 });
    for (var index = 0; index < scrollVisible.length; index += 12) animateIn(scrollVisible.slice(index, index + 12), { profile: 'scroll' });
  }, { threshold: .06, rootMargin: '0px 0px -12px 0px' }) : null;
  var heroObserver = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) { entry.target.toggleAttribute('data-motion-hero-visible', entry.isIntersecting); });
  }, { threshold: 0 }) : null;
  function unbindHero() {
    if (!hero) return;
    if (heroObserver) heroObserver.unobserve(hero);
    hero.removeAttribute('data-motion-hero-ready');
    hero.removeAttribute('data-motion-hero-visible');
    hero = null;
  }
  function bindHero(el) {
    if (hero && hero.isConnected) return;
    unbindHero();
    hero = el;
    el.setAttribute('data-motion-hero-ready', '');
    if (heroObserver) heroObserver.observe(el);
    else el.setAttribute('data-motion-hero-visible', '');
  }

  function resetTabPlacement(bar, record) {
    if (record.readyFrame) cancelAnimationFrame(record.readyFrame);
    record.readyFrame = 0;
    record.positioned = false;
    record.indicator.style.transition = 'none';
    bar.removeAttribute('data-motion-tabs-ready');
  }

  function paintTabs() {
    tabFrame = 0;
    var updates = [];
    tabQueue.forEach(function (bar) {
      var record = tabs.get(bar);
      if (!record || !bar.isConnected) return;
      if (document.hidden || blocked(bar)) { resetTabPlacement(bar, record); return; }
      // A button renderer may replace innerHTML. Reattach its decorative highlight.
      if (record.indicator.parentNode !== bar) {
        resetTabPlacement(bar, record);
        bar.prepend(record.indicator);
      }
      // Direct tab controls match the public hook contract and its CSS selector.
      var active = Array.prototype.find.call(bar.children, function (child) { return child.matches(activeTabSelector); });
      if (!active) {
        resetTabPlacement(bar, record);
        if (record.resizeObserver && record.active) record.resizeObserver.unobserve(record.active);
        record.active = null;
        return;
      }
      // BoundingClientRect includes a button's temporary press/hover transform.
      // Layout offsets do not: the indicator remains aligned after release.
      var width = active.offsetWidth, height = active.offsetHeight;
      if (!width || !height || !bar.offsetWidth || active.offsetParent !== bar) { resetTabPlacement(bar, record); return; }
      var underline = bar.getAttribute('data-motion-tabs') === 'underline';
      updates.push({
        bar: bar, record: record, active: active,
        x: active.offsetLeft,
        y: active.offsetTop + (underline ? height - 3 : 0),
        width: width, height: underline ? 3 : height,
        radius: underline ? '2px' : getComputedStyle(active).borderRadius
      });
    });
    tabQueue.clear();
    updates.forEach(function (update) {
      var indicator = update.record.indicator;
      indicator.style.width = update.width + 'px';
      indicator.style.height = update.height + 'px';
      indicator.style.borderRadius = update.radius;
      indicator.style.transform = 'translate3d(' + update.x + 'px,' + update.y + 'px,0)';
      update.bar.setAttribute('data-motion-tabs-ready', '');
      if (!update.record.positioned) {
        update.record.positioned = true;
        update.record.readyFrame = requestAnimationFrame(function () {
          update.record.readyFrame = 0;
          if (update.bar.isConnected && update.record.positioned) indicator.style.removeProperty('transition');
        });
      }
      if (update.record.resizeObserver && update.record.active !== update.active) {
        if (update.record.active) update.record.resizeObserver.unobserve(update.record.active);
        update.record.resizeObserver.observe(update.active);
      }
      update.record.active = update.active;
    });
  }
  function queueTab(bar) {
    tabQueue.add(bar);
    if (!tabFrame) tabFrame = requestAnimationFrame(paintTabs);
  }
  function bindTabs(bar) {
    if (tabs.has(bar)) return;
    if (!bar.hasAttribute('data-motion-tabs')) bar.setAttribute('data-motion-tabs', 'pill');
    var indicator = document.createElement('span');
    indicator.className = 'experience-v3-tab-highlight';
    indicator.setAttribute('aria-hidden', 'true');
    bar.prepend(indicator);
    var record = { indicator: indicator, active: null, observer: null, resizeObserver: null, update: null, positioned: false, readyFrame: 0 };
    indicator.style.transition = 'none';
    record.update = function () { queueTab(bar); };
    if ('ResizeObserver' in window) { record.resizeObserver = new ResizeObserver(record.update); record.resizeObserver.observe(bar); }
    if ('MutationObserver' in window) {
      record.observer = new MutationObserver(record.update);
      record.observer.observe(bar, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'aria-selected', 'aria-pressed', 'aria-current'] });
    }
    bar.addEventListener('click', record.update, { passive: true });
    tabs.set(bar, record);
    queueTab(bar);
  }
  function prune() {
    syncModal();
    pruneCards();
    tabs.forEach(function (record, bar) {
      if (bar.isConnected) return;
      if (record.observer) record.observer.disconnect();
      if (record.resizeObserver) record.resizeObserver.disconnect();
      if (record.readyFrame) cancelAnimationFrame(record.readyFrame);
      bar.removeEventListener('click', record.update);
      record.indicator.remove();
      bar.removeAttribute('data-motion-tabs-ready');
      tabs.delete(bar); tabQueue.delete(bar);
    });
    pendingReveals.forEach(function (el) {
      if (el.isConnected && el.hasAttribute('data-reveal') && el.getAttribute('data-reveal') !== 'none') return;
      if (revealObserver) revealObserver.unobserve(el);
      pendingReveals.delete(el); seenReveals.delete(el);
    });
    Array.from(animations).forEach(function (record) { if (blocked(record.el)) record.cancel(); });
    if (hero && (!hero.isConnected || !hero.hasAttribute('data-motion-hero'))) unbindHero();
    if (pressed && unavailable(pressed)) clearPress();
    if (activeCard && blocked(activeCard)) resetCard();
    if (pointerInteraction && unavailable(pointerInteraction.target)) releaseInteraction(true);
  }

  function scan(scope) {
    if (scope.nodeType === 1 && !scope.isConnected) return;
    forMatches(scope, '[data-motion-card]', bindCard);
    forMatches(scope, '[data-motion-hero]', bindHero);
    forMatches(scope, tabSelector, bindTabs);
    forMatches(scope, pressSelector, bindControl);
    forMatches(scope, '[data-reveal]', function (el) {
      if (el.getAttribute('data-reveal') === 'none') return;
      if (seenReveals.has(el)) return;
      seenReveals.add(el);
      if (revealObserver) { pendingReveals.add(el); revealObserver.observe(el); }
    });
  }
  function queueScan(scope) {
    if (scope && (scope.nodeType === 1 || scope.nodeType === 9)) scanRoots.add(scope);
    if (scanFrame) return;
    scanFrame = requestAnimationFrame(function () {
      scanFrame = 0;
      prune();
      var pending = Array.from(scanRoots);
      scanRoots.clear();
      if (pending.length > 32) scan(document.body);
      else pending.forEach(scan);
    });
  }
  function syncMotionState() {
    var returning = root.getAttribute('data-experience-visible') === 'false';
    root.setAttribute('data-experience-visible', document.hidden ? 'false' : 'true');
    root.setAttribute('data-experience-motion', reduced.matches || saveData() ? 'off' : 'on');
    // Resume in the current layout; later selections keep their normal slide.
    if (document.hidden || returning) tabs.forEach(function (record, bar) { resetTabPlacement(bar, record); });
    if (!canMove()) resetCard();
    if (!canAnimate()) {
      releaseInteraction(true); clearPress(); cancelAnimations();
      forMatches(document, '.site-feedback-ring', function (el) { el.remove(); });
    }
    if (!document.hidden) { prune(); tabs.forEach(function (record, bar) { queueTab(bar); }); }
  }
  function listenMedia(query, callback) {
    if (query.addEventListener) query.addEventListener('change', callback);
    else if (query.addListener) query.addListener(callback);
  }
  function isDecoration(node) {
    return node.nodeType === 1 && (node.matches(decorationSelector) || !!node.closest(decorationSelector));
  }
  function boot() {
    if (started) return;
    started = true;
    root.setAttribute('data-experience-v3', '');
    syncMotionState(); scan(document);
    document.addEventListener('pointerdown', beginInteraction, { passive: true, capture: true });
    document.addEventListener('pointerdown', press, { passive: true });
    document.addEventListener('pointerup', endInteraction, { passive: true, capture: true });
    document.addEventListener('pointercancel', endInteraction, { passive: true, capture: true });
    document.addEventListener('pointerup', releasePress, { passive: true, capture: true });
    document.addEventListener('pointercancel', releasePress, { passive: true, capture: true });
    document.addEventListener('pointerout', function (event) {
      if (pointerInteraction && !pointerInteraction.released && pointerInteraction.pointerId === event.pointerId &&
        (!event.relatedTarget || !pointerInteraction.target.contains(event.relatedTarget))) releaseInteraction(false);
      if (pressed && pressedPointer === event.pointerId && (!event.relatedTarget || !pressed.contains(event.relatedTarget))) clearPress();
    }, { passive: true });
    document.addEventListener('lostpointercapture', function (event) {
      if (pointerInteraction && !pointerInteraction.released && pointerInteraction.pointerId === event.pointerId) releaseInteraction(false);
      if (pressedPointer === event.pointerId) clearPress();
    }, { passive: true });
    document.addEventListener('click', function () { if (pointerInteraction && pointerInteraction.released) releaseInteraction(false); }, { passive: true, capture: true });
    document.addEventListener('focusin', function (event) { syncModal(); settleFocusedEntry(event.target); }, true);
    document.addEventListener('keydown', keyPress);
    document.addEventListener('keyup', function (event) { if (pressedKey === event.key) finishPress(); }, true);
    document.addEventListener('focusout', function (event) { if (pressedKey && pressed && pressed.contains(event.target)) clearPress(); });
    document.addEventListener('visibilitychange', syncMotionState);
    document.addEventListener('scroll', function () { cardQuietUntil = Date.now() + 140; resetCard(); }, { passive: true, capture: true });
    document.addEventListener('close', function (event) {
      // Native close is queued: a prior close must not clear a reopened dialog's
      // new press, feedback, or entry animation.
      if (!(event.target instanceof Element) || event.target.matches('dialog[open]')) return;
      if (pressed && event.target.contains(pressed)) clearPress();
      if (activeCard && event.target.contains(activeCard)) resetCard();
      cancelWithin(event.target);
      syncModal();
    }, true);
    window.addEventListener('blur', function () { releaseInteraction(true); resetCard(); clearPress(); });
    window.addEventListener('pagehide', function () {
      root.setAttribute('data-experience-visible', 'false');
      releaseInteraction(true); resetCard(); clearPress(); cancelAnimations();
    });
    window.addEventListener('pageshow', syncMotionState);
    window.addEventListener('resize', function () { resetCard(); tabs.forEach(function (record, bar) { queueTab(bar); }); }, { passive: true });
    listenMedia(reduced, syncMotionState);
    listenMedia(finePointer, syncMotionState);
    if (connection && connection.addEventListener) connection.addEventListener('change', syncMotionState);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { tabs.forEach(function (record, bar) { queueTab(bar); }); });
    if ('MutationObserver' in window) {
      new MutationObserver(function (records) {
        records.forEach(function (record) {
          if (record.type === 'attributes') {
            if (/^(hidden|inert|open|disabled|aria-disabled|aria-busy)$/.test(record.attributeName)) {
              if (record.attributeName === 'open') syncModal();
              if (pointerInteraction && unavailable(pointerInteraction.target)) releaseInteraction(true);
              if (pressed && unavailable(pressed)) clearPress();
              if (activeCard && blocked(activeCard)) resetCard();
              if (blocked(record.target) || unavailable(record.target)) cancelWithin(record.target);
              if (/^(hidden|inert|open)$/.test(record.attributeName)) tabs.forEach(function (tab, bar) { if (record.target.contains(bar)) queueTab(bar); });
            } else queueScan(record.target);
            return;
          }
          Array.prototype.forEach.call(record.addedNodes, function (node) { if (node.nodeType === 1 && !isDecoration(node)) queueScan(node); });
          if (Array.prototype.some.call(record.removedNodes, function (node) { return node.nodeType === 1 && !isDecoration(node); })) queueScan();
        });
      }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-motion-card', 'data-motion-hero', 'data-motion-tabs', 'data-motion-press', 'data-reveal', 'hidden', 'inert', 'open', 'disabled', 'aria-disabled', 'aria-busy'] });
    }
  }

  window.JXExperienceV3 = { version: 7, refresh: function (scope) { queueScan(scope || document); }, animateIn: animateIn, pulse: pulse };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
