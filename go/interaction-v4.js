(function () {
  'use strict';
  if (window.JXUI) return;

  var host, messageNode, actionButton, closeButton, activeNotice = null;
  var timer = 0, deadline = 0, remaining = 0, sequence = 0, hovered = false;
  var queuedNotice = null;
  var fallbackAnchor = null, fallbackAnchorValue = null;
  var busyStates = new WeakMap();
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  function visible(element) {
    return element && element.isConnected && element.getClientRects().length && !element.closest('[hidden],[inert],[aria-hidden="true"]');
  }
  function isNoticePopoverOpen() {
    try { return !!host && host.matches(':popover-open'); } catch (_) { return false; }
  }
  function setFallbackAnchor(parent) {
    var next = parent && parent !== document.body ? parent : null;
    if (next === fallbackAnchor) return;
    if (fallbackAnchor) {
      if (fallbackAnchorValue === null) fallbackAnchor.removeAttribute('data-jx-feedback-fallback');
      else fallbackAnchor.setAttribute('data-jx-feedback-fallback', fallbackAnchorValue);
    }
    fallbackAnchor = next;
    fallbackAnchorValue = next ? next.getAttribute('data-jx-feedback-fallback') : null;
    if (next) next.setAttribute('data-jx-feedback-fallback', '');
  }
  function anchorNotice() {
    if (!host || !activeNotice) return;
    var dialogs = document.querySelectorAll('dialog[open]');
    var customDialogs = Array.from(document.querySelectorAll('[role="dialog"][aria-modal="true"]')).filter(visible);
    var focusedDialog = document.activeElement && document.activeElement.closest('dialog[open],[role="dialog"][aria-modal="true"]');
    if (!visible(focusedDialog)) focusedDialog = null;
    var currentDialog = host.parentElement && host.parentElement.closest('dialog[open],[role="dialog"][aria-modal="true"]');
    if (!visible(currentDialog)) currentDialog = null;
    var parent = focusedDialog || currentDialog || (dialogs.length ? dialogs[dialogs.length - 1] : customDialogs.length ? customDialogs[customDialogs.length - 1] : document.body);
    if (host.parentElement !== parent) {
      try { if (isNoticePopoverOpen()) host.hidePopover(); } catch (_) {}
      setFallbackAnchor(null);
      parent.appendChild(host);
    }
    host.removeAttribute('inert');
    host.hidden = false;
    if (typeof host.showPopover === 'function') {
      if (host.getAttribute('popover') !== 'manual') host.setAttribute('popover', 'manual');
      try { if (!isNoticePopoverOpen()) host.showPopover(); } catch (_) {}
    }
    if (isNoticePopoverOpen()) setFallbackAnchor(null);
    else {
      // A failed popover must also leave its UA display:none state. While it
      // lives inside a modal, keep fixed positioning relative to the viewport.
      host.removeAttribute('popover');
      setFallbackAnchor(parent);
    }
  }
  function pauseTimer() {
    if (!timer) return;
    clearTimeout(timer); timer = 0;
    remaining = Math.max(1, deadline - Date.now());
  }
  function resumeTimer() {
    if (!activeNotice || timer || hovered || document.hidden || host.contains(document.activeElement)) return;
    if (!remaining) {
      // A persistent notice has no expiry to release a queued newer result.
      if (queuedNotice) {
        var queued = queuedNotice; queuedNotice = null;
        notify(queued.message, queued.options);
      }
      return;
    }
    var current = sequence;
    deadline = Date.now() + remaining;
    timer = setTimeout(function () { if (current === sequence) dismissNotice(true); }, remaining);
  }
  function dismissNotice(showQueued) {
    if (!host || !activeNotice) return;
    var previous = activeNotice;
    var restore = host.contains(document.activeElement);
    clearTimeout(timer); timer = 0; remaining = 0; activeNotice = null; hovered = false;
    try { if (host.matches(':popover-open')) host.hidePopover(); } catch (_) {}
    host.hidden = true;
    host.removeAttribute('data-visible');
    setFallbackAnchor(null);
    if (restore && visible(previous.source)) previous.source.focus({ preventScroll: true });
    if (showQueued && queuedNotice) {
      var queued = queuedNotice; queuedNotice = null;
      notify(queued.message, queued.options);
    }
  }
  function createNotice() {
    if (host) return;
    host = document.createElement('div');
    host.id = 'jx-feedback-root';
    host.className = 'jx-feedback';
    host.setAttribute('data-jx-feedback', '');
    host.setAttribute('popover', 'manual');
    host.hidden = true;
    host.innerHTML = '<span class="jx-feedback-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path class="jx-feedback-check" d="m5 12 4 4L19 6"/><path class="jx-feedback-info" d="M12 7h.01M12 11v6"/></svg></span><p class="jx-feedback-message" role="status" aria-live="polite" aria-atomic="true"></p><button class="jx-feedback-close" type="button" aria-label="关闭提示">×</button><button class="jx-feedback-action" type="button" hidden></button>';
    messageNode = host.querySelector('.jx-feedback-message');
    actionButton = host.querySelector('.jx-feedback-action');
    closeButton = host.querySelector('.jx-feedback-close');
    host.addEventListener('pointerenter', function () { hovered = true; pauseTimer(); });
    host.addEventListener('pointerleave', function () { hovered = false; resumeTimer(); });
    host.addEventListener('focusin', pauseTimer);
    host.addEventListener('focusout', function () { setTimeout(resumeTimer, 0); });
    closeButton.addEventListener('click', function () { dismissNotice(true); });
    actionButton.addEventListener('click', function () {
      if (!activeNotice || typeof activeNotice.onAction !== 'function') return;
      var action = activeNotice.onAction;
      queuedNotice = null;
      dismissNotice(false);
      try {
        Promise.resolve(action()).catch(function () { notify('操作暂时未完成，请重试。', { tone: 'error' }); });
      } catch (_) { notify('操作暂时未完成，请重试。', { tone: 'error' }); }
    });
    document.body.appendChild(host);
    new MutationObserver(function (changes) {
      if (activeNotice && changes.some(function (change) { return change.type === 'attributes' || change.removedNodes.length; })) anchorNotice();
    }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'open', 'inert', 'aria-hidden'] });
  }
  function notify(message, options) {
    options = options || {};
    if (!document.body) {
      var pending = true;
      document.addEventListener('DOMContentLoaded', function () { if (pending) notify(message, options); }, { once: true });
      return { dismiss: function () { pending = false; } };
    }
    createNotice();
    if (activeNotice && host.contains(document.activeElement)) {
      var queued = { message: message, options: options };
      queuedNotice = queued;
      return { dismiss: function () { if (queuedNotice === queued) queuedNotice = null; } };
    }
    // A newer visible result supersedes anything held while focus was here.
    queuedNotice = null;
    clearTimeout(timer); timer = 0;
    sequence += 1;
    var current = sequence;
    var hasAction = !!options.actionLabel && typeof options.onAction === 'function';
    var source = options.source && typeof options.source.focus === 'function' ? options.source : document.activeElement;
    activeNotice = { source: source, onAction: options.onAction };
    host.dataset.tone = ['success', 'error', 'info'].includes(options.tone) ? options.tone : 'info';
    host.dataset.hasAction = String(hasAction);
    actionButton.hidden = !hasAction;
    actionButton.textContent = hasAction ? options.actionLabel : '';
    messageNode.textContent = String(message || '');
    // Short success confirmations do not contain an action or require a reading
    // decision. Interactive/error notices retain their longer reading window.
    var transient = options.transient === true && !hasAction && options.tone !== 'error';
    remaining = options.duration === 0 ? 0 : Math.max(hasAction ? 8000 : transient ? 1500 : 4200, Number(options.duration) || (options.tone === 'error' ? 8000 : transient ? 2500 : 4200));
    anchorNotice();
    host.setAttribute('data-visible', '');
    resumeTimer();
    return { dismiss: function () { if (current === sequence) dismissNotice(true); } };
  }
  function setBusy(button, busy, label) {
    if (!button) return;
    if (busy) {
      if (!busyStates.has(button)) busyStates.set(button, { disabled: button.disabled, label: button.innerHTML, ariaBusy: button.getAttribute('aria-busy') });
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
      if (label) button.textContent = label;
    } else {
      var previous = busyStates.get(button);
      if (previous) {
        button.disabled = previous.disabled;
        if (label) button.textContent = label; else button.innerHTML = previous.label;
        if (previous.ariaBusy === null) button.removeAttribute('aria-busy'); else button.setAttribute('aria-busy', previous.ariaBusy);
        busyStates.delete(button);
      } else {
        if (label) button.textContent = label;
      }
    }
  }
  function requestError(code, writing, started, timedOut) {
    var uncertain = writing && started;
    var messages = {
      OFFLINE: '设备当前离线，请连接网络后重试。',
      REQUEST_TIMEOUT: uncertain ? '响应时间较长，暂未确认是否提交成功。请先核对记录，避免重复提交。' : '加载时间较长，请稍后重试。',
      NETWORK_ERROR: uncertain ? '网络连接中断，暂未确认是否提交成功。请保留当前内容，避免连续重复提交。' : '网络连接中断，请检查网络后重试。',
      REQUEST_ABORTED: uncertain ? '请求已停止，提交结果尚未确认。' : '请求已取消。'
    };
    var error = new Error(messages[code]);
    error.name = code === 'REQUEST_ABORTED' ? 'AbortError' : code === 'REQUEST_TIMEOUT' ? 'RequestTimeoutError' : 'RequestError';
    error.code = code;
    error.uncertain = uncertain;
    error.timedOut = !!timedOut;
    return error;
  }
  async function request(url, options) {
    options = options || {};
    var init = Object.assign({}, options);
    var method = String(init.method || 'GET').toUpperCase();
    var writing = method !== 'GET' && method !== 'HEAD';
    // A browser connectivity hint can be stale behind a proxy or VPN. Public
    // read-only catalogs explicitly probe the endpoint and use its real result.
    var allowOfflineProbe = init.allowOfflineProbe === true && !writing;
    delete init.allowOfflineProbe;
    var timeout = Number(init.timeoutMs) || (writing ? 20000 : 12000);
    delete init.timeoutMs;
    var callerSignal = init.signal;
    if (callerSignal && callerSignal.aborted) throw requestError('REQUEST_ABORTED', writing, false, false);
    if (navigator.onLine === false && !allowOfflineProbe) throw requestError('OFFLINE', writing, false, false);
    var controller = new AbortController();
    var timedOut = false, started = false;
    var forwardAbort = function () { controller.abort(); };
    if (callerSignal) callerSignal.addEventListener('abort', forwardAbort, { once: true });
    init.signal = controller.signal;
    if (!init.credentials) init.credentials = 'same-origin';
    var timeoutId = setTimeout(function () { timedOut = true; controller.abort(); }, Math.max(1, Math.min(timeout, 120000)));
    try {
      started = true;
      var response = await window.JXPublicMobile.mobileFetch(url, init);
      // These business endpoints return small JSON responses. Consume the body
      // within the same deadline, so a stalled body cannot leave a form busy.
      var bytes = method === 'HEAD' || response.status === 204 || response.status === 205 || response.status === 304 ? null : await response.arrayBuffer();
      return new Response(bytes, { status: response.status, statusText: response.statusText, headers: response.headers });
    } catch (error) {
      if (timedOut) throw requestError('REQUEST_TIMEOUT', writing, started, true);
      if (callerSignal && callerSignal.aborted) throw requestError('REQUEST_ABORTED', writing, started, false);
      throw requestError('NETWORK_ERROR', writing, started, false);
    } finally {
      clearTimeout(timeoutId);
      if (callerSignal) callerSignal.removeEventListener('abort', forwardAbort);
    }
  }
  function pulse(element) {
    if (!element) return;
    if (window.JXExperienceV3 && window.JXExperienceV3.pulse) { window.JXExperienceV3.pulse(element); return; }
    if (reduced.matches || document.hidden || !element.animate) return;
    try { element.animate([{ opacity: .7 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' }); } catch (_) {}
  }
  document.addEventListener('close', function (event) { if (event.target.tagName === 'DIALOG') anchorNotice(); }, true);
  document.addEventListener('toggle', function (event) { if (event.target.tagName === 'DIALOG') anchorNotice(); }, true);
  document.addEventListener('visibilitychange', function () { if (document.hidden) pauseTimer(); else resumeTimer(); });
  document.addEventListener('invalid', function (event) {
    if (event.target.matches('input,select,textarea')) event.target.setAttribute('aria-invalid', 'true');
  }, true);
  function clearValidation(event) {
    var field = event.target;
    if (field.matches('input[aria-invalid],select[aria-invalid],textarea[aria-invalid]') && field.validity.valid) field.removeAttribute('aria-invalid');
  }
  document.addEventListener('input', clearValidation);
  document.addEventListener('change', clearValidation);
  window.addEventListener('offline', function () { notify('设备已离线，填写的内容请先保留。联网后再提交。', { tone: 'error', duration: 0 }); });
  window.addEventListener('online', function () { notify('设备已重新连接网络，可以重试刚才的操作。', { tone: 'info' }); });
  window.JXUI = Object.freeze({ dismiss:function(){dismissNotice(false);}, notify: notify, setBusy: setBusy, request: request, pulse: pulse });
})();
