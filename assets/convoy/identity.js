/* Hooks for the existing Three.js compositor and page transition lifecycle. */
window.Convoy = (() => {
  let photos;
  let finishTimer;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  // Preserve the original registration. Only use the small WebP as a silhouette.
  let fullCar;
  function carSurface(mask) {
    if (fullCar) return fullCar;
    fullCar = (async () => {
      const photo = new Image();
      photo.src = '/PorscheFIXED.png';
      await photo.decode();
      const w = photo.naturalWidth, h = photo.naturalHeight;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', {willReadFrequently:true});
      ctx.drawImage(photo,0,0);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(mask,0,0,w,h);
      ctx.globalCompositeOperation = 'source-over';

      // The white studio matte is baked into the last few tyre pixels.
      // Keep fractional coverage, but use rubber colour right to the edge.
      for (const x of [0.11,0.70]) {
        const left = Math.floor(w*x), top = Math.floor(h*.86);
        const area = ctx.getImageData(left, top, Math.ceil(w*.17), Math.ceil(h*.05));
        const pixels = area.data;
        for (let i=0;i<pixels.length;i+=4) {
          if (!pixels[i+3]) continue;
          const white = Math.min(pixels[i],pixels[i+1],pixels[i+2]);
          if (white <= 30) continue;
          pixels[i+3] *= (255-white)/225;
          pixels[i] = pixels[i+1] = pixels[i+2] = 9;
        }
        ctx.putImageData(area,left,top);
      }
      return canvas;
    })();
    return fullCar;
  }
  function refineCar(texture) {
    carSurface(texture.image).then(canvas => {
      texture.image = canvas;
      texture.needsUpdate = true;
    }).catch(() => { /* Keep the preloaded WebP if the full photo is unavailable. */ });
  }
  function fallbackCar() {
    const hero = document.querySelector('.gl-fallback [data-gl="head"]');
    if (!hero) return;
    const mask = new Image();
    mask.src = '/assets/convoy/gt3rs-fixed.webp';
    mask.decode().then(() => carSurface(mask)).then(canvas => {
      hero.prepend(canvas);
      canvas.className = 'trs-car';
      hero.classList.add('trs-hd');
    }).catch(() => {});
  }
  document.addEventListener('DOMContentLoaded', fallbackCar);
  function textures(TextureLoader) {
    if (!photos) {
      const loader = new TextureLoader();
      photos = ['gt3rs-fixed', 'gt3rs-cutaway', 'engine-lines', 'contact'].map(name => {
        const texture = loader.load('/assets/convoy/' + name + (name === 'contact' ? '.png' : '.webp'), name === 'gt3rs-fixed' ? refineCar : undefined);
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
    }, reducedMotion.matches ? 300 : 500);
  }
  // profile.riv is btn-ui with only the two hamburger glyph fills hidden.
  // Keep the original animation inputs independent from the menu's click state.
  let profileInputs, profileColor;
  function profileTheme(color) {
    profileColor = color;
    if (!profileInputs) return;
    profileInputs['color-transparent'].value = color === 'transparent';
    profileInputs['color-white'].value = color === 'white';
  }
  function profileRive(rive, instances) {
    const button = document.querySelector('.trs-profile');
    if (!button || button.querySelector('canvas')) return;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    button.prepend(canvas);
    const player = new rive.Rive({
      src:'/assets/convoy/profile.riv', canvas,
      artboard:'hamburger', stateMachines:'hamburger', autoplay:true,
      layout:new rive.Layout({fit:rive.Fit.Contain, alignment:rive.Alignment.center}),
      onLoad() {
        player.resizeDrawingSurfaceToCanvas();
        profileInputs = Object.fromEntries(player.stateMachineInputs('hamburger').map(input => [input.name,input]));
        const light = document.querySelector('[data-nav-theme]')?.dataset.navTheme === 'light';
        profileTheme(profileColor || (light ? 'white' : 'transparent'));
        button.classList.add('rive-ready');
        const hover = active => { profileInputs.hover.value = active; };
        button.addEventListener('mouseenter', () => hover(true));
        button.addEventListener('mouseleave', () => hover(false));
        button.addEventListener('touchstart', () => hover(true), {passive:true});
        for (const event of ['touchend','touchcancel']) button.addEventListener(event, () => hover(false));
      }
    });
    instances.push(player);
  }
  // The same resolution is used for the main canvas and several offscreen
  // passes. Bound their pixel count even with OS scaling or browser zoom.
  function renderRatio(width, height) {
    const limit = width > 768 && !document.querySelector('[data-gl="head"]') ? 1.25 : 2;
    const dpr = Math.min(window.devicePixelRatio, limit);
    if (width < 992) return dpr;
    const budget = navigator.deviceMemory <= 4 ? 1920 * 1080 : 2560 * 1440;
    return Math.min(dpr, Math.sqrt(budget / (width * height)));
  }
  return {renderRatio, profileRive, profileTheme, textures, cover, reveal, reducedMotion};
})();
document.addEventListener('pointermove', event => {
  if (!document.documentElement.classList.contains('gl-fallback')) return;
  const hero = document.querySelector('[data-gl="head"]');
  if (!hero) return;
  const rect = hero.getBoundingClientRect();
  hero.style.setProperty('--scan-x', (event.clientX - rect.left) + 'px');
  hero.style.setProperty('--scan-y', (event.clientY - rect.top) + 'px');
}, { passive:true });

// Keep the fixed monogram at the two ends of the page, clear of the section marks.
(() => {
  const update = () => {
    const page = document.documentElement;
    if (page.classList.contains('gl-fallback') && innerWidth >= 992) {
      const hero = document.querySelector('[data-gl="head"]');
      if (hero) {
        const progress = Math.min(1, Math.max(0, scrollY / (innerHeight * .5)));
        const scale = Math.min(.5, innerWidth / innerHeight * .23);
        hero.style.setProperty('--trs-hero-scale', 1 - (1 - scale) * progress);
        hero.style.setProperty('--trs-hero-opacity', 1 - .84 * progress);
      }
    }
    const remaining = page.scrollHeight - innerHeight - scrollY;
    page.classList.toggle('trs-light-footer', innerWidth >= 992 && innerHeight >= 570 &&
      remaining < innerHeight * .15 && !!document.querySelector('.s.is-footer[data-footer-theme="white"]'));
    page.classList.toggle('trs-interior', scrollY > innerHeight * .15 && remaining > innerHeight * .25);
  };
  document.addEventListener('DOMContentLoaded', () => {
    update();
    new ResizeObserver(update).observe(document.body);
  });
  window.addEventListener('pageshow', update);
  window.addEventListener('resize', update);
  window.addEventListener('scroll', update, {passive:true});
})();
