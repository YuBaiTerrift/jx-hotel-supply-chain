/* A shared, bounded visual layer. Real text, links and forms remain the source
   of truth; no screenshots, external assets or cloned controls are involved. */
(function () {
  'use strict';
  if (window.JXAtmosphereV30) return;
  var root = document.documentElement;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)');
  var forced = matchMedia('(forced-colors: active)');
  var fine = matchMedia('(hover: hover) and (pointer: fine)');
  var connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  var canvas, context, dustCanvas, dustContext, sprite, points = [], sparks = [];
  var frame = null, last = 0, elapsed = 0, width = 0, height = 0, ratio = 1;
  var focused = true, fontsReady = !document.fonts || document.fonts.status === 'loaded';
  var frameSamples = 0, frameTotal = 0, flights = [], runtimeAvailable = !!window.JXMotionV32;
  var externalLanguageMorph = false, morphIntent = 0, fontWait = null;
  if (document.fonts) document.fonts.ready.then(function () { fontsReady = true; }, function () {});
  var started = false, suspended = false, unavailable = false, modal = false, editing = false;
  var dust = null, hover = null, pendingPointer = null, scrollEnergy = 0, lastScroll = 0;
  var pointer = { x: -1000, y: -1000, active: false };
  var tau = Math.PI * 2;
  root.setAttribute('data-site-atmosphere', 'v32');

  function listen(query, fn) {
    if (query.addEventListener) query.addEventListener('change', fn);
    else if (query.addListener) query.addListener(fn);
  }
  function permitted() { return !reduced.matches && !forced.matches && !(connection && connection.saveData); }
  function awake() { return started && !suspended && !document.hidden && focused && permitted(); }
  function shouldRun() { return awake() && (dust || !modal && !editing && canvas); }
  function clamp(n, low, high) { return Math.max(low, Math.min(high, n)); }
  function ease(a, b, value) { var p = clamp((value - a) / (b - a), 0, 1); return p * p * (3 - 2 * p); }
  function safeContext(element, frequent) {
    try { return element.getContext('2d', frequent ? { alpha: true, willReadFrequently: true } : { alpha: true }); }
    catch (_) { return null; }
  }
  function clearSurface(ctx) {
    try { if (ctx) ctx.clearRect(0, 0, width, height); } catch (_) {}
  }
  function failVisuals() {
    // A lost or failing graphics context must never leave real text hidden.
    endDust(); clearHover(); stop(); unavailable = true;
    if (canvas) canvas.remove();
    if (dustCanvas) dustCanvas.remove();
    canvas = dustCanvas = context = dustContext = sprite = null;
    points.length = 0;
  }
  function makeSprite(tone) {
    var image = document.createElement('canvas'); image.width = image.height = 48;
    var ctx = safeContext(image); if (!ctx) return null;
    var light = ctx.createRadialGradient(24, 24, 0, 24, 24, 23);
    light.addColorStop(0, 'rgba(' + tone + ',1)');
    light.addColorStop(.075, 'rgba(' + tone + ',.9)');
    light.addColorStop(.2, 'rgba(' + tone + ',.48)');
    light.addColorStop(.55, 'rgba(' + tone + ',.12)');
    light.addColorStop(1, 'rgba(' + tone + ',0)');
    ctx.fillStyle = light; ctx.fillRect(0, 0, 48, 48); return image;
  }
  function createSurface(name) {
    var element = document.createElement('canvas');
    element.className = name;
    element.id = name === 'site-atmosphere-v30' ? 'ambient-particles-canvas' : 'text-powder-canvas';
    element.setAttribute('aria-hidden', 'true'); element.setAttribute('data-i18n-skip', '');
    element.setAttribute('role', 'presentation'); element.inert = true;
    document.body.appendChild(element); return element;
  }
  function resize() {
    if (!canvas) return;
    var nextWidth = Math.max(1, document.documentElement.clientWidth || innerWidth);
    var nextHeight = Math.max(1, innerHeight);
    var nextCount = nextWidth < 760 || !fine.matches ? 28 : 56;
    var nextRatio = Math.min(devicePixelRatio || 1, 2, Math.sqrt((nextWidth < 760 ? 3000000 : 6200000) / (nextWidth * nextHeight)));
    if (nextWidth === width && nextHeight === height && nextRatio === ratio && nextCount === points.length) return;
    endDust(); width = nextWidth; height = nextHeight;
    // Retina detail with a bounded backing store; touch uses half the particles.
    ratio = nextRatio;
    try {
      [canvas, dustCanvas].forEach(function (element) {
        if (!element) return;
        element.width = Math.max(1, Math.floor(width * ratio)); element.height = Math.max(1, Math.floor(height * ratio));
      });
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (dustContext) dustContext.setTransform(ratio, 0, 0, ratio, 0, 0);
    } catch (_) { failVisuals(); return; }
    var count = nextCount;
    points = Array.from({ length: count }, function (_, i) {
      return { x: (i * .61803398875 + .07) % 1, y: (i * .38196601125 + .13) % 1,
        phase: Math.random() * tau, speed: 5 + Math.random() * 9,
        size: i % 7 === 0 ? 14 + Math.random() * 6 : 5 + Math.random() * 8,
        alpha: .27 + Math.random() * .3, depth: .4 + Math.random() * .6, tone: i % 4 };
    });
    canvas.setAttribute('data-particle-count', String(count));
    canvas.setAttribute('data-pixel-ratio', String(Math.round(ratio * 100) / 100));
  }
  function ensureSurface() {
    if (canvas || unavailable || !document.body) return;
    try {
      sprite = ['241,207,138', '212,168,87', '246,242,234', '153,187,222'].map(makeSprite); if (sprite.some(function (item) { return !item; })) { unavailable = true; return; }
      canvas = createSurface('site-atmosphere-v30'); context = safeContext(canvas);
      if (!context) { failVisuals(); return; }
      resize();
    } catch (_) { failVisuals(); }
  }
  function clearHover() {
    if (hover) { hover.removeAttribute('data-atmosphere-hover'); hover.style.removeProperty('--atmosphere-x'); hover.style.removeProperty('--atmosphere-y'); }
    hover = null; pendingPointer = null;
  }
  function stop() {
    flights.length = 0;
    if (frame) frame(); frame = null; last = 0;
    if (canvas) { canvas.removeAttribute('data-atmosphere-running'); clearSurface(context); }
    sparks.length = 0;
  }
  function queue() { if (!frame && runtimeAvailable && shouldRun() && window.JXMotionV32) frame = window.JXMotionV32.addFrame(draw); }
  function sync() {
    modal = root.hasAttribute('data-experience-modal') || !!document.querySelector('dialog[open],[aria-modal="true"]:not([hidden]):not([aria-hidden="true"]),#sheet[aria-hidden="false"],#inquiryModal:not([hidden])');
    var active = document.activeElement;
    editing = root.getAttribute('data-keyboard-open') === 'true' || !!(active && active.matches && active.matches('input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]),textarea,select,[contenteditable="true"]'));
    if (!awake() || modal || editing) { endDust(); clearHover(); stop(); return; }
    ensureSurface(); if (!canvas) return;
    canvas.setAttribute('data-atmosphere-running', ''); queue();
  }
  function paintAmbient(delta) {
    context.clearRect(0, 0, width, height);
    var travel = scrollEnergy; scrollEnergy *= Math.exp(-delta * 4.5);
    if(window.JXAir46) window.JXAir46(context,width,height,delta);
    else points.forEach(function (point) {
      point.y -= (point.speed + travel * point.depth * 35) * delta / height;
      if (point.y < -.06) point.y += 1.12;
      var x = point.x * width + Math.sin(elapsed * .23 + point.phase) * (10 + 9 * point.depth);
      var y = point.y * height + Math.cos(elapsed * .18 + point.phase) * 8;
      if (pointer.active && fine.matches) {
        var dx = x - pointer.x, dy = y - pointer.y, distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < 140 && distance > 1) { var repel = (1 - distance / 140) * 14 * point.depth; x += dx / distance * repel; y += dy / distance * repel; }
      }
      var edge = .26 + .74 * Math.pow(Math.abs(x / width - .5) * 2, 1.35);
      var fade = Math.min(1, Math.max(0, y / 100), Math.max(0, (height - y) / 95));
      context.globalAlpha = point.alpha * edge * fade * (.8 + Math.sin(elapsed * .55 + point.phase) * .16);
      context.drawImage(sprite[point.tone], x - point.size / 2, y - point.size / 2, point.size, point.size);
    });
    sparks = sparks.filter(function (spark) {
      spark.life += delta; var p = spark.life / spark.duration; if (p >= 1) return false;
      var d = 1 - Math.pow(1 - p, 3);
      var x = spark.x + Math.cos(spark.angle) * spark.distance * d;
      var y = spark.y + Math.sin(spark.angle) * spark.distance * d - p * 8;
      context.globalAlpha = (1 - p) * .72;
      context.drawImage(sprite[0], x - 7, y - 7, 14, 14); return true;
    });
    flights = flights.filter(function (flight) {
      flight.life += delta; var p = Math.min(1, flight.life / .62), t = 1 - Math.pow(1 - p, 2);
      for (var j = 0; j < 8; j++) {
        var q = clamp(t - j * .025, 0, 1), x = flight.x + (flight.tx - flight.x) * q;
        var y = flight.y + (flight.ty - flight.y) * q - Math.sin(q * Math.PI) * Math.min(140, Math.abs(flight.tx - flight.x) * .2 + 50);
        context.globalAlpha = (1 - p) * (1 - j / 9); context.drawImage(sprite[0], x - 7, y - 7, 14, 14);
      }
      return p < 1;
    });
    context.globalAlpha = 1;
    if (hover && pendingPointer && hover.isConnected) {
      var box = hover.getBoundingClientRect();
      hover.style.setProperty('--atmosphere-x', clamp(pendingPointer.x - box.left, 0, box.width) + 'px');
      hover.style.setProperty('--atmosphere-y', clamp(pendingPointer.y - box.top, 0, box.height) + 'px');
      pendingPointer = null;
    }
  }
  function draw(now) {
    if (!shouldRun()) { stop(); return; }
    var rawDelta = last ? Math.max(0, (now - last) / 1000) : 0;
    var delta = Math.min(rawDelta, .04);
    last = now; elapsed += delta;
    if (rawDelta > 0) { frameSamples++; frameTotal += rawDelta; }
    if (canvas && frameSamples === 120) { canvas.setAttribute('data-frame-interval-ms', (frameTotal / frameSamples * 1000).toFixed(1)); frameSamples = 0; frameTotal = 0; }
    try {
      if (dust) { context.clearRect(0, 0, width, height); paintDust(now); }
      else paintAmbient(delta);
    } catch (_) { failVisuals(); return; }
  }
  function burst(x, y, count) {
    if (!awake() || modal || editing || !canvas) return;
    for (var i = 0; i < count; i++) sparks.push({ x: x, y: y, angle: i / count * tau + Math.random() * .45,
      distance: 15 + Math.random() * 29, life: 0, duration: .45 + Math.random() * .25 });
    if (sparks.length > 40) sparks.splice(0, sparks.length - 40);
    queue();
  }

  /* Capture glyph geometry from visible display text. Values, editable content,
     user-authored text, images and the language control itself are excluded. */
  var textSelector = '.site-nav-link,.site-brand strong,.site-brand small,.site-account-label,.site-cart-label,.site-mobile-link span,h1,h2,h3,h4[data-i18n],h4.i18n-morph-target,[data-language-dust],.home-intro-feature strong';
  var textSkip = 'form,input,textarea,select,option,[contenteditable],[data-user-content],[translate="no"],[data-i18n-skip],[data-site-language-toggle],[inert],[hidden]';
  function captureText(elements) {
    var remaining = width < 760 ? 480 : 900, records = [];
    elements.forEach(function (element) {
      if (remaining < 1 || records.length >= 22 || !element.isConnected || element.closest(textSkip)) return;
      if (element.querySelector('input,textarea,select,canvas,img,svg,button')) return;
      if (records.some(function (record) { return record.element.contains(element); })) return;
      var box = element.getBoundingClientRect(), computed = getComputedStyle(element);
      if (box.width < 1 || box.height < 1 || box.bottom < 0 || box.top > height || box.right < 0 || box.left > width || computed.visibility === 'hidden' || Number(computed.opacity) === 0) return;
      // Headings in an inactive scroll chapter must not leave ghost text.
      var ancestor = element.parentElement;
      while (ancestor && ancestor !== document.body) {
        var style = getComputedStyle(ancestor);
        if (style.visibility === 'hidden' || Number(style.opacity) < .1) return;
        ancestor = ancestor.parentElement;
      }
      var walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT), node, runs = [];
      while ((node = walker.nextNode()) && remaining > 0) {
        if (!node.nodeValue.trim() || node.parentElement.closest(textSkip)) continue;
        var nodeStyle = getComputedStyle(node.parentElement), offset = 0, range = document.createRange();
        var font = nodeStyle.fontStyle + ' ' + nodeStyle.fontWeight + ' ' + nodeStyle.fontSize + ' ' + nodeStyle.fontFamily;
        var color = nodeStyle.color;
        if (color === 'transparent' || color === 'rgba(0, 0, 0, 0)') color = computed.color === 'rgba(0, 0, 0, 0)' ? '#ac854b' : computed.color;
        Array.from(node.nodeValue).forEach(function (character) {
          var start = offset; offset += character.length;
          if (remaining < 1 || !character.trim()) return;
          range.setStart(node, start); range.setEnd(node, offset);
          var rect = range.getBoundingClientRect();
          if (!rect.width || !rect.height || rect.bottom < 0 || rect.top > height || rect.left > width || rect.right < 0) return;
          runs.push({ char: character, x: rect.left, y: rect.top, height: rect.height, size: parseFloat(nodeStyle.fontSize), font: font, color: color });
          remaining--;
        });
      }
      if (runs.length) records.push({ element: element, text: element.textContent, runs: runs });
    });
    return records;
  }
  function raster(records) {
    var image = document.createElement('canvas');
    var scale = Math.min(1, 1600 / width, 1100 / height);
    image.width = Math.ceil(width * scale); image.height = Math.ceil(height * scale);
    var ctx = safeContext(image, true); if (!ctx) return null;
    ctx.scale(scale, scale); ctx.textBaseline = 'alphabetic';
    records.forEach(function (record) { record.runs.forEach(function (run) {
      ctx.font = run.font; ctx.fillStyle = run.color;
      var metric = ctx.measureText(run.char);
      var ascent = metric.actualBoundingBoxAscent || run.size * .8, descent = metric.actualBoundingBoxDescent || run.size * .15;
      ctx.fillText(run.char, run.x, run.y + (run.height + ascent - descent) / 2);
    }); });
    var bytes;
    try { bytes = ctx.getImageData(0, 0, image.width, image.height).data; } catch (_) { return null; }
    var samples = [], seen = 0, budget = width < 760 ? 1200 : 2400;
    // Reservoir sampling bounds memory even for a full viewport of large titles.
    for (var y = 0; y < image.height; y += 2) for (var x = 0; x < image.width; x += 2) {
      var at = (y * image.width + x) * 4;
      if (bytes[at + 3] < 72) continue;
      seen++;
      var sample = { x: x / scale, y: y / scale };
      if (samples.length < budget) samples.push(sample);
      else { var index = Math.floor(Math.random() * seen); if (index < budget) samples[index] = sample; }
    }
    samples.sort(function (a, b) { return Math.floor(a.y / 32) - Math.floor(b.y / 32) || a.x - b.x; });
    return { image: image, points: samples };
  }
  function endDust(reason) {
    var ended = dust;
    if (dust) {
      dust.elements.forEach(function (element) { element.removeAttribute('data-language-dust-hidden'); });
      if (dustCanvas) {
        root.setAttribute('data-dust-outcome', reason || 'interrupted');
        root.setAttribute('data-dust-last-phase', dust.phase);
      }
    }
    dust = null;
    root.removeAttribute('data-language-dust-running');
    if (dustCanvas) { dustCanvas.remove(); dustCanvas = dustContext = null; }
    if (ended) document.dispatchEvent(new CustomEvent('jx:languagemorphend', { detail: { reason: reason || 'interrupted', duration: ended.duration } }));
  }
  function prepareLanguage() {
    endDust();
    if (!awake() || editing || modal || !fontsReady || document.fonts && document.fonts.status === 'loading' || !runtimeAvailable || !window.JXMotionV32) return null;
    ensureSurface(); if (!canvas) return null;
    try { return captureText(Array.from(document.querySelectorAll(textSelector))); } catch (_) { return null; }
  }
  function finishLanguage(before) {
    endDust();
    if (!before || !awake() || editing || modal) return;
    var targets = before.filter(function (record) { return record.element.isConnected && record.text !== record.element.textContent; });
    if (!targets.length) return;
    try {
      var elements = targets.map(function (record) { return record.element; });
      var after = captureText(elements), oldMask = raster(targets), newMask = raster(after);
      if (!oldMask || !newMask || !oldMask.points.length || !newMask.points.length) return;
      dustCanvas = createSurface('site-language-dust-v30'); dustContext = safeContext(dustCanvas);
      if (!dustContext) { endDust(); return; }
      dustCanvas.width = Math.ceil(width * ratio); dustCanvas.height = Math.ceil(height * ratio);
      dustContext.setTransform(ratio, 0, 0, ratio, 0, 0);
      var count = Math.max(oldMask.points.length, newMask.points.length), particles = [];
      for (var i = 0; i < count; i++) {
        var from = oldMask.points[Math.floor(i / count * oldMask.points.length)];
        var to = newMask.points[Math.floor(i / count * newMask.points.length)];
        particles.push({ from: from, to: to, dx: (Math.random() - .5) * 118, dy: -34 - Math.random() * 62, phase: Math.random() * tau, size: .8 + Math.random() * .9, color: i % 4 === 0 ? '#f6f2ea' : i % 2 ? '#f1cf8a' : '#d4a857' });
      }
      dust = { oldMask: oldMask.image, newMask: newMask.image, elements: elements, particles: particles,
        start: 0, duration: width < 760 ? 780 : 940, scroll: window.scrollY, phase: '' };
      // The old glyph image is present before hiding its DOM, even if this
      // transaction begins after the current frame's shared ticker callback.
      dustContext.globalAlpha = 1; dustContext.drawImage(dust.oldMask, 0, 0, width, height);
      elements.forEach(function (element) { element.setAttribute('data-language-dust-hidden', ''); });
      root.setAttribute('data-language-dust-running', '');
      root.setAttribute('data-dust-outcome', 'running');
      root.setAttribute('data-dust-duration', String(dust.duration));
      dustCanvas.setAttribute('data-dust-particles', String(count));
      sparks.length = 0; queue();
    } catch (_) { endDust(); }
  }
  function paintDust(now) {
    if (!dust.start) dust.start = now;
    var p = Math.min(1, (now - dust.start) / dust.duration), phase = p < .4 ? 'scatter' : p < .85 ? 'gather' : 'settle';
    if (phase !== dust.phase) { dust.phase = phase; dustCanvas.setAttribute('data-dust-phase', phase); }
    dustContext.clearRect(0, 0, width, height);
    dustContext.globalAlpha = 1 - ease(0, .18, p);
    dustContext.drawImage(dust.oldMask, 0, 0, width, height);
    dustContext.globalAlpha = ease(.72, 1, p);
    dustContext.drawImage(dust.newMask, 0, 0, width, height);
    var travel = ease(.12, .94, p), wave = Math.sin(Math.PI * p);
    // Curl of a smooth 2D potential creates a bounded, divergence-free wind.
    var windTime = p * 3.8;
    dustContext.globalAlpha = ease(.02, .22, p) * (1 - ease(.8, 1, p));
    dust.particles.forEach(function (point) {
      var curlX = Math.sin(point.from.x * .016 + windTime) * Math.cos(point.from.y * .018 - windTime);
      var curlY = -Math.cos(point.from.x * .016 + windTime) * Math.sin(point.from.y * .018 - windTime);
      var settle = p > .72 ? Math.sin((p - .72) * 26) * Math.exp(-(p - .72) * 15) * 3 : 0;
      var inverse = 1 - travel;
      var controlX = (point.from.x + point.to.x) / 2 + point.dx + curlX * 40;
      var controlY = (point.from.y + point.to.y) / 2 + point.dy + curlY * 32;
      var x = inverse * inverse * point.from.x + 2 * inverse * travel * controlX + travel * travel * point.to.x + settle;
      var y = inverse * inverse * point.from.y + 2 * inverse * travel * controlY + travel * travel * point.to.y;
      dustContext.fillStyle = point.color;
      dustContext.fillRect(x, y, point.size, point.size);
    });
    dustContext.globalAlpha = 1;
    if (p >= 1) endDust('completed');
  }
  function settleFontWait(ready) {
    var pending = fontWait;
    if (!pending) return;
    fontWait = null; clearTimeout(pending.timer); pending.resolve(ready);
  }
  function cancelLanguage(reason) {
    morphIntent++; settleFontWait(false); endDust(reason);
  }
  function waitForFonts() {
    if (!document.fonts || fontsReady && document.fonts.status !== 'loading') return Promise.resolve(true);
    fontsReady = false;
    return new Promise(function (resolve) {
      var pending = { resolve: resolve, timer: null }; fontWait = pending;
      // Reading and language choice cannot depend on a stalled web font.
      pending.timer = setTimeout(function () { if (fontWait === pending) settleFontWait(false); }, 450);
      document.fonts.ready.then(function () {
        fontsReady = true; if (fontWait === pending) settleFontWait(true);
      }, function () { if (fontWait === pending) settleFontWait(false); });
    });
  }
  function triggerLanguageMorph(applyNewLanguage) {
    if (typeof applyNewLanguage !== 'function') return Promise.resolve(false);
    cancelLanguage('replaced');
    var intent = morphIntent;
    function apply(canSample) {
      if (intent !== morphIntent || suspended) return false;
      var before = canSample ? prepareLanguage() : null;
      externalLanguageMorph = true;
      try { applyNewLanguage(); }
      catch (error) { endDust(); throw error; }
      finally { externalLanguageMorph = false; }
      if (intent !== morphIntent) { endDust(); return false; }
      finishLanguage(before); return true;
    }
    if (!awake() || editing || modal) { try { return Promise.resolve(apply(false)); } catch (error) { return Promise.reject(error); } }
    return waitForFonts().then(apply);
  }
  function boot() {
    if (started || !document.body) return; started = true; lastScroll = window.scrollY;
    if ('MutationObserver' in window) {
      var observer = new MutationObserver(sync);
      observer.observe(root, { attributes: true, attributeFilter: ['data-experience-modal', 'data-keyboard-open'] });
      document.querySelectorAll('dialog,[role="dialog"],#sheet,#inquiryModal').forEach(function (element) {
        observer.observe(element, { attributes: true, attributeFilter: ['open', 'hidden', 'aria-hidden'] });
      });
    }
    sync();
  }
  document.addEventListener('pointermove', function (event) {
    if (!fine.matches || event.pointerType === 'touch' || !awake() || modal || editing) return;
    pointer.x = event.clientX; pointer.y = event.clientY; pointer.active = true;
    var target = event.target.closest && event.target.closest('[data-site-preview]');
    if (hover !== target) { clearHover(); hover = target; if (hover) hover.setAttribute('data-atmosphere-hover', ''); }
    if (hover) pendingPointer = { x: event.clientX, y: event.clientY };
  }, { passive: true });
  document.addEventListener('pointerout', function (event) {
    if (!event.relatedTarget) { pointer.active = false; clearHover(); }
  }, { passive: true });
  document.addEventListener('pointerdown', function (event) {
    var target = event.target.closest && event.target.closest('a[href],button,summary,[data-site-preview]');
    if (!target || target.matches(':disabled,[aria-disabled="true"]')) return;
    if (!target.closest('[data-site-language-toggle]')) endDust();
    burst(event.clientX, event.clientY, event.pointerType === 'touch' ? 7 : 11);
  }, { passive: true });
  window.addEventListener('jx:motionready', function () { stop(); runtimeAvailable = true; sync(); });
  window.addEventListener('jx:motiondestroy', function () { runtimeAvailable = false; cancelLanguage('runtime-destroyed'); clearHover(); stop(); });
  window.addEventListener('blur', function () { focused = false; sync(); });
  window.addEventListener('focus', function () { focused = true; sync(); });
  window.addEventListener('jx:cart-add', function (event) {
    var from = event.detail && event.detail.source, target = document.querySelector('[data-site-cart-count]');
    if (!awake() || !from || !from.getBoundingClientRect || !target || modal) return;
    var a = from.getBoundingClientRect(), b = target.getBoundingClientRect();
    if (!a.width || a.bottom < 0 || a.top > height) return;
    flights.push({x:a.left+a.width/2,y:a.top+a.height/2,tx:b.left+b.width/2,ty:b.top+b.height/2,life:0});
    if (flights.length > 4) flights.shift(); queue();
  });
  document.addEventListener('focusin', sync);
  document.addEventListener('focusout', function () { queueMicrotask(sync); });
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape' || event.key === 'Tab') endDust(); });
  window.addEventListener('scroll', function () {
    var current = window.scrollY;
    if (dust && Math.abs(current - dust.scroll) > 2) endDust();
    scrollEnergy = Math.min(1.5, scrollEnergy + Math.abs(current - lastScroll) / 800); lastScroll = current;
  }, { passive: true });
  window.addEventListener('resize', function () { endDust(); resize(); sync(); }, { passive: true });
  window.addEventListener('pagehide', function () { suspended = true; cancelLanguage('pagehide'); clearHover(); stop(); });
  window.addEventListener('popstate', function () { cancelLanguage('history'); });
  window.addEventListener('pageshow', function () { suspended = false; resize(); sync(); });
  document.addEventListener('visibilitychange', sync);
  listen(reduced, sync); listen(forced, sync); listen(fine, function () { if (!fine.matches) { pointer.active = false; clearHover(); } resize(); sync(); });
  if (connection && connection.addEventListener) connection.addEventListener('change', sync);
  window.JXAtmosphereV32 = window.JXAtmosphereV30 = { prepareLanguage: prepareLanguage, finishLanguage: finishLanguage, cancelLanguage: cancelLanguage, triggerLanguageMorph: triggerLanguageMorph, get isLanguageMorphApplying() { return externalLanguageMorph; }, spawnBurst: function (x, y, count) { burst(Number(x) || 0, Number(y) || 0, clamp(Number(count) || 11, 1, 40)); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true }); else boot();
})();
