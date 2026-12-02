/* Hooks for the existing Three.js compositor and page transition lifecycle. */
window.Convoy = (() => {
  let photos;
  let finishTimer;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  function textures(TextureLoader) {
    if (!photos) {
      const loader = new TextureLoader();
      photos = ['gt3rs-fixed', 'gt3rs-cutaway', 'engine-lines'].map(name => {
        const texture = loader.load('/assets/convoy/' + name + '.webp');
        texture.colorSpace = 'srgb';
        return texture;
      });
    }
    return photos;
  }
  function cover(layer) {
    clearTimeout(finishTimer);
    layer.dataset.phase = 'cover';
    layer.style.visibility = 'visible';
    layer.style.pointerEvents = 'auto';
  }
  function reveal(layer) {
    clearTimeout(finishTimer);
    layer.dataset.phase = 'exit';
    finishTimer = setTimeout(() => {
      layer.style.visibility = 'hidden';
      layer.style.pointerEvents = 'none';
    }, reducedMotion.matches ? 1 : 500);
  }
  return {textures, cover, reveal, reducedMotion};
})();
document.addEventListener('pointermove', event => {
  if (!document.documentElement.classList.contains('gl-fallback')) return;
  const hero = document.querySelector('[data-gl="head"]');
  if (!hero) return;
  const rect = hero.getBoundingClientRect();
  hero.style.setProperty('--scan-x', (event.clientX - rect.left) + 'px');
  hero.style.setProperty('--scan-y', (event.clientY - rect.top) + 'px');
}, { passive:true });
