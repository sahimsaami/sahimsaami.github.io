(() => {
  const header = document.querySelector('.site-header');
  const menu = header.querySelector('.menu-toggle');
  const navigation = header.querySelector('.primary-nav');
  const links = [...navigation.querySelectorAll('a'), header.querySelector('.header-contact')];
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  const mobile = matchMedia('(max-width: 720px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function setMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    header.toggleAttribute('data-menu-open', open);
  }

  header.setAttribute('data-enhanced', '');
  menu.hidden = false;
  menu.addEventListener('click', () => setMenu(!header.hasAttribute('data-menu-open')));
  mobile.addEventListener('change', () => setMenu(false));
  header.addEventListener('click', event => {
    if (!header.hasAttribute('data-menu-open') || !event.target.closest('a')) return;
    if (navigation.contains(event.target)) menu.focus({ preventScroll: true });
    setMenu(false);
  });
  document.addEventListener('pointerdown', event => {
    if (header.hasAttribute('data-menu-open') && !header.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !header.hasAttribute('data-menu-open')) return;
    setMenu(false);
    menu.focus();
  });

  let headerFrame = 0;
  let activeSection = 0;

  function updateHeader() {
    headerFrame = 0;
    const scrolled = window.scrollY;
    const total = document.documentElement.scrollHeight - window.innerHeight;
    const progress = total > 0 ? Math.min(1, scrolled / total) : 0;
    header.style.setProperty('--header-progress', progress);
    header.classList.toggle('is-scrolled', scrolled > 12);

    const marker = Math.max(header.offsetHeight + 20, window.innerHeight * .34);
    let next = sections.findLastIndex(section => section.getBoundingClientRect().top <= marker);
    if (progress >= .995) next = sections.length - 1;
    next = Math.max(0, next);
    if (next === activeSection) return;
    links[activeSection].removeAttribute('aria-current');
    links[next].setAttribute('aria-current', 'location');
    activeSection = next;
  }

  function queueHeader() {
    if (!headerFrame) headerFrame = requestAnimationFrame(updateHeader);
  }

  window.addEventListener('scroll', queueHeader, { passive: true });
  window.addEventListener('resize', queueHeader, { passive: true });
  window.addEventListener('load', queueHeader, { once: true });
  queueHeader();

  const about = document.querySelector('[data-about]');
  const panels = [...about.querySelectorAll('[data-about-panel]')];
  const panelStage = about.querySelector('.about-panels');
  const tabs = [...about.querySelectorAll('.about-tabs a')];
  const count = about.querySelector('[data-about-count]');
  const sequence = value => String(value).padStart(2, '0');
  let activePanel = -1;
  let panelMotion;
  let gesture;

  function selectPanel(index, animate = true) {
    if (index === activePanel) return;
    panelMotion?.cancel();

    for (const [position, panel] of panels.entries()) {
      panel.hidden = position !== index;
      if (panel.hidden) tabs[position].removeAttribute('aria-current');
      else tabs[position].setAttribute('aria-current', 'location');
    }

    const direction = index < activePanel ? -1 : 1;
    activePanel = index;
    about.dataset.aboutIndex = index;
    const label = tabs[index].textContent;
    count.textContent = sequence(index + 1) + ' / ' + sequence(panels.length);
    count.setAttribute('aria-label', label + ', subsection ' + (index + 1) + ' of ' + panels.length);

    if (animate && !reducedMotion.matches) {
      panelMotion = panels[index].animate(
        [{ opacity: .5, transform: 'translateX(' + direction * 11 + 'px)' }, { opacity: 1, transform: 'translateX(0)' }],
        { duration: 330, easing: 'cubic-bezier(.22, 1, .36, 1)' }
      );
    }
    queueHeader();
  }

  function panelFromHash() {
    return panels.findIndex(panel => '#' + panel.id === location.hash);
  }

  function goToPanel(index) {
    const next = (index + panels.length) % panels.length;
    const hash = '#' + panels[next].id;
    if (hash !== location.hash) {
      try { history.pushState(null, '', hash); }
      catch { location.hash = hash; }
    }
    selectPanel(next);
    if (panelStage.getBoundingClientRect().top < header.offsetHeight - 24) {
      about.scrollIntoView({ block: 'start' });
    }
  }

  function restorePanel(behavior = 'instant') {
    const index = panelFromHash();
    if (index === -1) return;
    selectPanel(index, false);
    requestAnimationFrame(() => about.scrollIntoView({ block: 'start', behavior }));
  }

  for (const [index, tab] of tabs.entries()) {
    tab.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      goToPanel(index);
    });
  }

  about.addEventListener('click', event => {
    const button = event.target.closest('[data-about-step]');
    if (button) goToPanel(activePanel + Number(button.dataset.aboutStep));
  });

  about.querySelector('.about-tabs').addEventListener('keydown', event => {
    const directions = { ArrowLeft: -1, ArrowRight: 1 };
    if (!Object.hasOwn(directions, event.key)) return;
    event.preventDefault();
    goToPanel(activePanel + directions[event.key]);
    tabs[activePanel].focus({ preventScroll: true });
  });

  panelStage.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' || !event.isPrimary || event.target.closest('button, a')) return;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });

  panelStage.addEventListener('pointerup', event => {
    if (gesture?.id !== event.pointerId) return;
    const distance = event.clientX - gesture.x;
    const vertical = event.clientY - gesture.y;
    gesture = undefined;
    if (Math.abs(distance) > 54 && Math.abs(distance) > Math.abs(vertical) * 1.65) {
      goToPanel(activePanel + (distance < 0 ? 1 : -1));
    }
  });

  panelStage.addEventListener('pointercancel', () => { gesture = undefined; });
  about.setAttribute('data-enhanced', '');
  about.querySelector('[data-about-controls]').hidden = false;
  selectPanel(Math.max(0, panelFromHash()), false);
  restorePanel();
  window.addEventListener('hashchange', () => restorePanel(reducedMotion.matches ? 'instant' : 'smooth'));

  const copy = document.querySelector('[data-copy-email]');
  const copyStatus = document.querySelector('[data-copy-status]');
  const emailLink = copy.previousElementSibling;
  const email = emailLink.getAttribute('href').slice('mailto:'.length);
  let copyTimer;

  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(email);
      copyStatus.textContent = 'Email copied.';
    } catch {
      const selection = getSelection();
      if (selection) {
        const range = document.createRange();
        range.selectNodeContents(emailLink);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      copyStatus.textContent = 'Email selected. Use your device’s Copy command.';
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { copyStatus.textContent = ''; }, 4500);
  });
})();
