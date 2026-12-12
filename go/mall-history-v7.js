(function () {
  'use strict';

  // Store navigation only. Contact details, cart contents and submissions stay
  // in their existing stores and are never replayed by browser history.
  var key = 'jxMallNavigation';
  function viewOf(value) {
    if (!value || typeof value !== 'object') return null;
    if (value.kind === 'product' && typeof value.id === 'string' && value.id) {
      var view = { kind: 'product', id: value.id };
      if (value.section === 'graphics' || value.section === 'specs') view.section = value.section;
      return view;
    }
    return ['cart', 'orders', 'copy'].includes(value.kind) ? { kind: value.kind } : null;
  }
  function fromURL() {
    var params = new URL(location.href).searchParams;
    if (params.get('orders') === '1') return { kind: 'orders' };
    if (params.get('cart') === '1') return { kind: 'cart' };
    return viewOf({ kind: 'product', id: params.get('product'), section: params.get('section') });
  }
  function urlFor(view) {
    var url = new URL(location.href);
    ['product', 'section', 'cart', 'orders'].forEach(function (name) { url.searchParams.delete(name); });
    if (view) {
      if (view.kind === 'product') {
        url.searchParams.set('product', view.id);
        if (view.section) url.searchParams.set('section', view.section);
      } else url.searchParams.set(view.kind === 'orders' ? 'orders' : 'cart', '1');
    }
    return url;
  }
  function entry() {
    var record = history.state && history.state[key], view = record && viewOf(record.view);
    if (!view || record.version !== 1 || typeof record.token !== 'string') return null;
    return { version: 1, token: record.token, view: view, depth: record.depth === 2 ? 2 : 1,
      reader: typeof record.reader === 'string' ? record.reader : '' };
  }
  function stateFor(record) {
    var state = Object.assign({}, history.state && typeof history.state === 'object' ? history.state : {});
    delete state.mallOverlay; // Retire the older non-restorable sheet marker.
    if (record) state[key] = record;
    else delete state[key];
    return state;
  }
  window.JXMallHistory = {
    create: function (restore) {
      var restoring = false, pending = null;
      function render(record, fallback) {
        restoring = true;
        try { restore(record ? record.view : fallback || null, record ? record.reader : ''); }
        finally { restoring = false; }
      }
      function open(value) {
        var view = viewOf(value);
        if (!view || restoring) return;
        if (pending) { pending.desired = { view: view, reader: '' }; return; }
        var record = entry();
        if (record && record.depth === 2) {
          pending = { desired: { view: view, reader: '' } };
          history.back();
          return;
        }
        if (record) {
          record.view = view; record.reader = '';
          history.replaceState(stateFor(record), '', urlFor(view));
        } else {
          // A direct product link also gets a real list entry underneath it.
          history.replaceState(stateFor(null), '', urlFor(null));
          record = { version: 1, token: 'mall-' + Date.now() + '-' + Math.random().toString(36).slice(2), view: view, depth: 1, reader: '' };
          history.pushState(stateFor(record), '', urlFor(view));
        }
      }
      function openReader(src) {
        if (!src || restoring) return;
        if (pending) { if (pending.desired && pending.desired.view) pending.desired.reader = src; return; }
        var record = entry();
        if (!record) return;
        var wasReader = record.depth === 2;
        record.depth = 2; record.reader = String(src);
        history[wasReader ? 'replaceState' : 'pushState'](stateFor(record), '', urlFor(record.view));
      }
      function close() {
        if (restoring) return;
        if (pending) { pending.desired = { view: null, reader: '' }; return; }
        var record = entry();
        if (!record) return;
        pending = { desired: { view: null, reader: '' } };
        history.go(-record.depth);
      }
      function closeReader() {
        if (restoring) return;
        if (pending) { if (pending.desired) pending.desired.reader = ''; return; }
        var record = entry();
        if (!record || record.depth !== 2) return;
        pending = { desired: { view: record.view, reader: '' } };
        history.back();
      }
      function replaceSection(section) {
        if (restoring) return;
        if (pending) {
          var desired = pending.desired;
          if (desired && desired.view && desired.view.kind === 'product') {
            desired.view = viewOf(Object.assign({}, desired.view, { section: section }));
          }
          return;
        }
        var record = entry();
        if (!record || record.view.kind !== 'product') return;
        record.view = viewOf(Object.assign({}, record.view, { section: section }));
        history.replaceState(stateFor(record), '', urlFor(record.view));
      }
      // Closing or replacing a sheet is an internal traversal, not a request
      // to undo the language the user just chose. Reconcile its destination
      // before the language store's normal popstate listener reads the URL.
      // A browser Back/Forward without our pending action keeps URL semantics.
      window.addEventListener('popstate', function () {
        if (!pending) return;
        var language = window.JXI18n && window.JXI18n.language;
        if (language !== 'en' && language !== 'zh') return;
        var url = new URL(location.href);
        if (url.searchParams.get('lang') === language) return;
        url.searchParams.set('lang', language);
        history.replaceState(history.state, '', url);
      }, true);
      window.addEventListener('popstate', function () {
        if (pending) {
          var desired = pending.desired; pending = null;
          if (desired.view) {
            open(desired.view);
            if (desired.reader) openReader(desired.reader);
          } else if (entry()) {
            close(); // A whole-sheet close may follow a reader close in flight.
            return;
          }
        }
        render(entry(), fromURL());
      });
      return {
        open: open, close: close, openReader: openReader, closeReader: closeReader,
        replaceSection: replaceSection,
        start: function () {
          var record = entry();
          if (record) render(record);
          else {
            var view = fromURL();
            if (view) { open(view); render(entry()); }
          }
        }
      };
    }
  };
})();
