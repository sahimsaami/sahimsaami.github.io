(() => {
  const visualBase = document.currentScript.src;
  const hero = document.querySelector('.hero');
  const contact = document.querySelector('.contact-section');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const scripts = new Map();

  function loadScript(path) {
    if (!scripts.has(path)) {
      scripts.set(path, new Promise((resolve, reject) => {
        const node = document.createElement('script');
        node.src = new URL(path, visualBase);
        node.onload = resolve;
        node.onerror = reject;
        document.head.append(node);
      }));
    }
    return scripts.get(path);
  }

  const signal = document.querySelector('.loading-signal');
  const art = hero.querySelector('.hero-image');

  if (!art.complete && (!location.hash || location.hash === '#hero') && !reducedMotion.matches) {
    signal.hidden = false;
    const dismissSignal = () => {
      signal.classList.add('is-ready');
      window.setTimeout(() => { signal.hidden = true; }, 340);
    };
    art.decode().then(dismissSignal, dismissSignal);
    window.addEventListener('keydown', dismissSignal, { once: true });
    window.addEventListener('wheel', dismissSignal, { once: true, passive: true });
  }

  function setupReveals() {
    window.gsap.registerPlugin(window.ScrollTrigger);
    const preferences = window.gsap.matchMedia();
    preferences.add('(prefers-reduced-motion: no-preference)', () => {
      const blocks = document.querySelectorAll(
        '.projects-section .section-heading, .service-copy, .experience-section .section-heading, .research-layout > div:first-child, .contact-content'
      );

      for (const block of blocks) {
        const items = [...block.children];
        window.gsap.fromTo(items, { y: 13, opacity: .46 }, {
          y: 0, opacity: 1, duration: .6, stagger: .045, ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: block, start: 'top 90%', once: true }
        });
      }

      for (const visual of document.querySelectorAll('.service-visual, .research-visual')) {
        window.gsap.fromTo(visual, { scale: .975, opacity: .5 }, {
          scale: 1, opacity: 1, duration: .7, ease: 'power2.out', clearProps: 'transform,opacity',
          scrollTrigger: { trigger: visual, start: 'top 92%', once: true }
        });
      }
    });
  }

  if (!reducedMotion.matches) {
    const loadMotion = () => {
      loadScript('assets/vendor/gsap.min.js')
        .then(() => loadScript('assets/vendor/ScrollTrigger.min.js'))
        .then(setupReveals)
        .catch(() => {});

      const projectSection = document.querySelector('.projects-section');
      const preloadModal = () => loadScript('assets/vendor/motion-mini.js').catch(() => {});
      const nearProjects = new IntersectionObserver(([entry], observer) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        preloadModal();
      }, { rootMargin: '220px' });
      nearProjects.observe(projectSection);
      projectSection.addEventListener('pointerenter', preloadModal, { once: true });
      projectSection.addEventListener('focusin', preloadModal, { once: true });
    };

    if ('requestIdleCallback' in window) requestIdleCallback(loadMotion, { timeout: 850 });
    else window.addEventListener('load', loadMotion, { once: true });
  }

  const pointer = document.querySelector('.site-cursor');
  let pointerX = 0;
  let pointerY = 0;
  let currentX = 0;
  let currentY = 0;
  let pointerFrame = 0;
  let activeMagnet;
  let litSection;
  let sceneFrame = 0;

  function trackPointer() {
    pointerFrame = 0;
    currentX += (pointerX - currentX) * .27;
    currentY += (pointerY - currentY) * .27;
    pointer.style.transform = 'translate3d(' + currentX + 'px, ' + currentY + 'px, 0)';
    if (Math.abs(pointerX - currentX) + Math.abs(pointerY - currentY) > .3) {
      pointerFrame = requestAnimationFrame(trackPointer);
    }
  }

  function lightAt(section, x, y) {
    const box = section.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (x - box.left) / box.width));
    const ny = Math.max(0, Math.min(1, (y - box.top) / box.height));
    section.style.setProperty('--light-x', nx * 100 + '%');
    section.style.setProperty('--light-y', ny * 100 + '%');

    if (section === hero) {
      const deltaX = (nx - .5) * 2;
      const deltaY = (ny - .5) * 2;
      hero.style.setProperty('--hero-x', deltaX * 11 + 'px');
      hero.style.setProperty('--hero-y', deltaY * 7 + 'px');
      hero.dataset.sceneX = deltaX;
      hero.dataset.sceneY = deltaY;
    }
  }

  function clearPointerEffects() {
    if (activeMagnet) {
      activeMagnet.style.removeProperty('--magnet-x');
      activeMagnet.style.removeProperty('--magnet-y');
      activeMagnet = undefined;
    }
    if (litSection) {
      litSection.style.removeProperty('--light-x');
      litSection.style.removeProperty('--light-y');
      litSection = undefined;
    }
    hero.style.removeProperty('--hero-x');
    hero.style.removeProperty('--hero-y');
    delete hero.dataset.sceneX;
    delete hero.dataset.sceneY;
  }

  function hidePointer() {
    if (pointerFrame) cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    pointer.classList.remove('is-visible');
    clearPointerEffects();
  }

  document.addEventListener('pointermove', event => {
    if (!finePointer.matches || event.pointerType !== 'mouse') return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (!pointer.classList.contains('is-visible')) {
      currentX = pointerX;
      currentY = pointerY;
      pointer.classList.add('is-visible');
    }

    const target = event.target;
    const nextMagnet = target.closest('.magnetic');
    const nextSection = hero.contains(target) ? hero : contact.contains(target) ? contact : null;
    if (nextMagnet !== activeMagnet || nextSection !== litSection) clearPointerEffects();
    activeMagnet = nextMagnet;
    litSection = nextSection;
    if (litSection) lightAt(litSection, pointerX, pointerY);

    if (activeMagnet) {
      const box = activeMagnet.getBoundingClientRect();
      activeMagnet.style.setProperty('--magnet-x', (pointerX - box.left - box.width / 2) * .13 + 'px');
      activeMagnet.style.setProperty('--magnet-y', (pointerY - box.top - box.height / 2) * .16 + 'px');
    }

    if (target.closest('a, button, summary')) pointer.dataset.cursor = 'link';
    else if (target.closest('[data-carousel-stage]')) pointer.dataset.cursor = 'drag';
    else delete pointer.dataset.cursor;
    if (!pointerFrame) pointerFrame = requestAnimationFrame(trackPointer);
  }, { passive: true });

  document.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse') hidePointer();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', hidePointer);
  window.addEventListener('blur', hidePointer);
  finePointer.addEventListener('change', hidePointer);

  function updateSceneProgress() {
    sceneFrame = 0;
    if (reducedMotion.matches) {
      delete hero.dataset.sceneProgress;
      hero.style.removeProperty('--hero-scroll');
      return;
    }
    const progress = Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / hero.offsetHeight));
    hero.dataset.sceneProgress = progress;
    hero.style.setProperty('--hero-scroll', progress * 29 + 'px');
  }

  window.addEventListener('scroll', () => {
    if (!sceneFrame) sceneFrame = requestAnimationFrame(updateSceneProgress);
  }, { passive: true });
  reducedMotion.addEventListener('change', updateSceneProgress);
  updateSceneProgress();

  const optionalGraphics = !navigator.connection?.saveData && (navigator.deviceMemory || 4) > 2;
  if (optionalGraphics && !reducedMotion.matches && window.WebGL2RenderingContext) {
    const scenes = new IntersectionObserver((entries, observer) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        loadScript('assets/vendor/three-webgl.js')
          .then(() => loadScript('visual-scenes.js'))
          .then(() => window.PortfolioScenes.mount(target))
          .catch(() => {});
      }
    }, { rootMargin: '160px' });

    document.querySelectorAll('[data-world]').forEach(canvas => scenes.observe(canvas));
  }

  const portrait = document.querySelector('[data-portrait]');
  const photo = portrait.querySelector('img');
  const canvas = portrait.querySelector('canvas');
  const colors = ['#414a35', '#5a6947', '#78875b', '#92a776', '#afc787', '#d2e7ac', '#ecffd8'];
  let dots;
  let context;
  let visible = false;
  let portraitFrame = 0;
  let viewX = 0;
  let viewY = 0;
  let aimX = 0;
  let aimY = 0;

  function samplePortrait() {
    const resolution = matchMedia('(max-width: 720px)').matches ? 62 : 89;
    const sample = document.createElement('canvas');
    const sampling = sample.getContext('2d', { willReadFrequently: true });
    sample.width = sample.height = resolution;
    sampling.drawImage(photo, 0, 0, resolution, resolution);
    const { data } = sampling.getImageData(0, 0, resolution, resolution);
    const groups = colors.map(() => []);

    for (let row = 0; row < resolution; row++) {
      for (let column = 0; column < resolution; column++) {
        const u = (column / resolution - .5) * 2;
        const v = (row / resolution - .49) * 2;
        const edge = Math.hypot(u * 1.07, v * .94);
        if (edge > .95 || (edge > .54 && Math.random() > (1 - edge) * 2.45)) continue;

        const pixel = (column + row * resolution) * 4;
        const light = (data[pixel] * .24 + data[pixel + 1] * .65 + data[pixel + 2] * .11) / 255;
        const depth = Math.max(0, 1 - edge) * .36 + (light - .48) * .2;
        const shade = Math.min(colors.length - 1, Math.max(0, Math.floor(light * colors.length)));
        const radius = (light * .19 + .27) / resolution;

        groups[shade].push([u, v, depth, radius]);
      }
    }

    return groups;
  }

  function renderPortrait() {
    portraitFrame = 0;
    if (!visible || !dots || reducedMotion.matches || document.hidden) return;
    viewX += (aimX - viewX) * .17;
    viewY += (aimY - viewY) * .17;

    const size = canvas.width;
    const half = size * .5;
    const spread = size * .49;
    context.clearRect(0, 0, size, size);

    for (const [index, points] of dots.entries()) {
      context.fillStyle = colors[index];
      context.beginPath();
      for (const [u, v, depth, radius] of points) {
        const x = half + (u - depth * viewX + v * viewY * .018) * spread;
        const y = half + (v - depth * viewY - u * viewX * .025) * spread;
        const diameter = radius * size;
        context.rect(x - diameter * .5, y - diameter * .5, diameter, diameter);
      }
      context.fill();
    }

    portrait.setAttribute('data-particles', '');
    if (Math.abs(aimX - viewX) + Math.abs(aimY - viewY) > .003) queuePortrait();
  }

  function queuePortrait() {
    if (visible && !portraitFrame) portraitFrame = requestAnimationFrame(renderPortrait);
  }

  async function preparePortrait() {
    if (dots || reducedMotion.matches || !optionalGraphics) return;
    try {
      await photo.decode();
      dots = samplePortrait();
      context = canvas.getContext('2d', { alpha: true });
      if (!context) { dots = undefined; return; }
      resizePortrait();
    } catch { /* The original photograph stays visible if pixels cannot be read. */ }
  }

  function resizePortrait() {
    const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 1.5));
    if (size && canvas.width !== size) canvas.width = canvas.height = size;
    queuePortrait();
  }

  const portraitVisibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) return;
    if (dots) resizePortrait();
    else preparePortrait();
  });

  portraitVisibility.observe(portrait);
  new ResizeObserver(resizePortrait).observe(portrait);
  document.addEventListener('visibilitychange', queuePortrait);

  portrait.addEventListener('pointermove', event => {
    if (!finePointer.matches || !dots) return;
    const box = portrait.getBoundingClientRect();
    aimX = (event.clientX - box.left) / box.width - .5;
    aimY = (event.clientY - box.top) / box.height - .5;
    queuePortrait();
  }, { passive: true });

  portrait.addEventListener('pointerleave', () => {
    aimX = aimY = 0;
    queuePortrait();
  });

  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) portrait.removeAttribute('data-particles');
    else if (dots) queuePortrait();
    else if (visible) preparePortrait();
  });
})();
