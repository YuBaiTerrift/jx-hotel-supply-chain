/* Visual-only enhancements. Never changes permissions, forms or business data. */
(() => {
  const fallback = '/jx-hotel-supply-chain/go/assets/brand/states/image_missing.svg';
  document.addEventListener('error', event => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || image.dataset.brandFallback || !image.getAttribute('src')) return;
    image.dataset.brandFallback = '1';
    image.classList.add('jx-missing-image');
    image.alt = (image.alt || '图片') + '暂时无法加载';
    image.src = fallback;
  }, true);
  document.querySelector('#detail-contact-shortcut')?.addEventListener('click', () => {
    const section = document.querySelector('#detail-contact-section');
    if (!section || section.hidden) return;
    section.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const heading = section.querySelector('h3');
    if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
  });
})();
