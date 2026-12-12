(function () {
  'use strict';
  // Match the frame to the image's actual proportions without changing its
  // source. Product photography keeps its intentional contain treatment;
  // newly supplied portrait photography also receives the warm display base.
  var observer = null, active = false;
  function fitImage(image) {
    if (!image || image.tagName !== 'IMG' || !image.naturalWidth || !image.naturalHeight) return;
    var frame = image.parentElement;
    if (!frame || !frame.matches('.g-photo,.d-photo')) return;
    if (!frame.hasAttribute('data-media-fit')) frame.dataset.mediaFit = frame.classList.contains('fit-contain') ? 'contain' : 'cover';
    frame.classList.toggle('fit-contain', frame.dataset.mediaFit === 'contain' || image.naturalHeight > image.naturalWidth);
  }
  function scan(node) {
    if (!node || node.nodeType !== 1) return;
    fitImage(node);
    node.querySelectorAll('.g-photo > img,.d-photo > img').forEach(fitImage);
  }
  function loaded(event) { fitImage(event.target); }
  function start() {
    if (active || !document.body) return;
    active = true;
    scan(document.body);
    document.addEventListener('load', loaded, true);
    if (window.MutationObserver) {
      observer = new MutationObserver(function (records) {
        records.forEach(function (record) { record.addedNodes.forEach(scan); });
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }
  function stop() {
    active = false;
    document.removeEventListener('load', loaded, true);
    if (observer) observer.disconnect();
    observer = null;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', function (event) { if (event.persisted) start(); });
})();
