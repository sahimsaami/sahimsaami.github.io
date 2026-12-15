(() => {
  const carousel = document.querySelector('[data-carousel]');
  const stage = carousel.querySelector('[data-carousel-stage]');
  const cards = [...carousel.querySelectorAll('[data-project]')];
  const count = carousel.querySelector('[data-project-count]');
  const dialog = document.querySelector('[data-project-dialog]');
  if (typeof dialog.showModal !== 'function') return;

  const detailTitle = dialog.querySelector('#case-study-title');
  const gallery = dialog.querySelector('[data-gallery]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const projectLinks = cards.map(card => card.querySelector('[data-project-open]'));
  const technologySymbols = {
    React: '⚛', JavaScript: 'JS', HTML: '<>', CSS: '#', localStorage: '▤',
    'Node.js': 'N', Express: 'Ex', 'TVmaze API': '↔'
  };
  const twoDigits = number => String(number).padStart(2, '0');
  let active = 0;
  let opener;
  let returnScroll = 0;
  let gesture;
  let clickSuppressedUntil = 0;
  let detailMotion;

  function select(index) {
    active = (index + cards.length) % cards.length;
    const previous = (active + cards.length - 1) % cards.length;
    const next = (active + 1) % cards.length;
    for (const [position, card] of cards.entries()) {
      if (position === active) card.dataset.slot = 'current';
      else if (position === previous) card.dataset.slot = 'previous';
      else if (position === next) card.dataset.slot = 'next';
      else card.dataset.slot = 'hidden';

      const link = projectLinks[position];
      link.tabIndex = position === active ? 0 : -1;
      if (position !== active) card.setAttribute('aria-hidden', 'true');
      else card.removeAttribute('aria-hidden');
    }
    count.textContent = twoDigits(active + 1) + ' / ' + twoDigits(cards.length);
  }

  function showGallery(photos) {
    const figure = document.createElement('figure');
    const caption = document.createElement('figcaption');
    const thumbs = document.createElement('div');
    const buttons = [];
    figure.className = 'gallery-main';
    caption.className = 'gallery-caption';
    thumbs.className = 'gallery-thumbs';
    thumbs.setAttribute('role', 'group');
    thumbs.setAttribute('aria-label', 'Project screenshots');
    gallery.replaceChildren(figure);

    function showPhoto(index) {
      const photo = photos[index].cloneNode();
      photo.removeAttribute('loading');
      caption.textContent = photo.alt;
      figure.replaceChildren(photo, caption);
      for (const [position, button] of buttons.entries()) {
        button.setAttribute('aria-pressed', String(position === index));
      }
    }

    if (photos.length > 1) {
      for (const [index, photo] of photos.entries()) {
        const button = document.createElement('button');
        const thumb = photo.cloneNode();
        button.type = 'button';
        button.setAttribute('aria-label', photo.alt);
        button.addEventListener('click', () => showPhoto(index));
        thumb.alt = '';
        button.append(thumb);
        thumbs.append(button);
        buttons.push(button);
      }
      gallery.append(thumbs);
    }
    showPhoto(0);
  }

  function renderDetails() {
    const card = cards[active];
    const template = card.querySelector('[data-project-details]').content;
    detailTitle.textContent = card.querySelector('h3').textContent;
    dialog.querySelector('[data-case-category]').textContent = card.querySelector('.project-category').textContent;
    dialog.querySelector('[data-case-description]').textContent = card.querySelector('.project-description').textContent;
    const stack = Array.from(card.querySelector('.tag-list').children, tag => {
      const item = tag.cloneNode(true);
      const glyph = technologySymbols[tag.textContent];
      if (!glyph) return item;
      const symbol = document.createElement('span');
      symbol.className = 'tag-symbol';
      symbol.textContent = glyph;
      symbol.setAttribute('aria-hidden', 'true');
      item.prepend(symbol);
      return item;
    });
    dialog.querySelector('[data-case-stack]').replaceChildren(...stack);
    dialog.querySelector('[data-case-copy]').replaceChildren(template.querySelector('.project-detail-copy').cloneNode(true));
    showGallery([card.querySelector('.project-visual img'), ...template.querySelectorAll('.project-gallery-item img')]);

    if (!reducedMotion.matches && window.PortfolioMotion) {
      detailMotion?.stop();
      detailMotion = window.PortfolioMotion.animate(dialog.querySelector('.project-dialog-layout'),
        { opacity: [.5, 1], transform: ['translateY(7px)', 'translateY(0px)'] },
        { duration: .34, ease: [.22, 1, .36, 1] });
    }
  }

  function openProject(index, openedBy) {
    returnScroll = window.scrollY;
    select(index);
    opener = openedBy;
    renderDetails();
    dialog.showModal();
    dialog.scrollTo({ top: 0, behavior: 'instant' });
  }

  function selectFromHash() {
    const index = cards.findIndex(card => '#' + card.id === location.hash);
    if (index >= 0) select(index);
  }

  for (const link of projectLinks) {
    link.setAttribute('aria-haspopup', 'dialog');
  }

  carousel.setAttribute('data-enhanced', '');
  carousel.querySelector('[data-carousel-controls]').hidden = false;
  select(0);
  selectFromHash();
  window.addEventListener('hashchange', selectFromHash);

  carousel.addEventListener('click', event => {
    const card = event.target.closest('[data-project]');
    if (card && event.detail > 0 && performance.now() < clickSuppressedUntil) {
      event.preventDefault();
      return;
    }

    const step = event.target.closest('[data-project-step]');
    if (step) {
      select(active + Number(step.dataset.projectStep));
      return;
    }

    if (!card || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button > 0) return;
    const index = cards.indexOf(card);
    event.preventDefault();
    if (index !== active) {
      select(index);
      return;
    }
    openProject(index, projectLinks[index]);
  });

  carousel.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const focusCard = document.activeElement === projectLinks[active];
    select(active + (event.key === 'ArrowLeft' ? -1 : 1));
    if (focusCard) projectLinks[active].focus({ preventScroll: true });
  });

  stage.addEventListener('dragstart', event => event.preventDefault());
  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || !event.target.closest('[data-project]')) return;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, dragging: false };
  });

  stage.addEventListener('pointermove', event => {
    if (gesture?.id !== event.pointerId) return;
    const x = event.clientX - gesture.x;
    const y = event.clientY - gesture.y;

    if (!gesture.dragging) {
      if (Math.abs(y) > 10 && Math.abs(y) > Math.abs(x)) {
        gesture = undefined;
        return;
      }

      if (Math.abs(x) < 9 || Math.abs(x) < Math.abs(y) * 1.3) return;
      gesture.dragging = true;
      stage.setPointerCapture(event.pointerId);
      carousel.setAttribute('data-dragging', '');
    }

    if (!reducedMotion.matches) {
      const offset = Math.max(-95, Math.min(95, x * .46));
      carousel.style.setProperty('--drag-x', offset + 'px');
    }
  });

  function endDrag(event) {
    if (gesture?.id !== event.pointerId) return;
    if (gesture.dragging) {
      clickSuppressedUntil = performance.now() + 180;
      carousel.removeAttribute('data-dragging');
      carousel.style.removeProperty('--drag-x');
      if (event.type === 'pointerup') {
        const distance = event.clientX - gesture.x;
        if (Math.abs(distance) > 46) select(active + (distance < 0 ? 1 : -1));
      }
    }
    gesture = undefined;
  }

  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('lostpointercapture', event => {
    if (event.target === stage) endDrag(event);
  });

  dialog.addEventListener('click', event => {
    const button = event.target.closest('[data-detail-step]');
    if (!button) return;
    select(active + Number(button.dataset.detailStep));
    renderDetails();
    dialog.scrollTo({ top: 0, behavior: 'instant' });
  });

  dialog.addEventListener('close', () => {
    detailMotion?.stop();
    dialog.querySelector('.project-dialog-layout').style.removeProperty('opacity');
    dialog.querySelector('.project-dialog-layout').style.removeProperty('transform');
    const target = opener === projectLinks[active] ? opener : projectLinks[active];
    target?.focus({ preventScroll: true });
    window.scrollTo({ top: returnScroll, behavior: 'instant' });
  });
})();
