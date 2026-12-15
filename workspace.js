const sceneControls = document.querySelector('.scene-controls');
const scenePreview = document.querySelector('.scene-preview');
const previewPanels = [...scenePreview.querySelectorAll('[data-peek]')];
const sceneDialog = document.querySelector('#workspace-viewer');
const sceneTitle = document.querySelector('#workspace-title');
const scenePanels = [...sceneDialog.querySelectorAll('[data-view]')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let sceneTrigger;
let previewTimeout;

function createTypewriter(code, interval, onComplete = () => {}) {
  const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
  const parts = [];
  let length = 0;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    parts.push({ node, text: node.data, offset: length });
    length += node.length;
  }
  let frame;
  let rendered = length;

  function render(count) {
    if (count === rendered) return;
    for (const { node, text, offset } of parts) {
      const visible = text.slice(0, Math.max(0, count - offset));
      if (node.data !== visible) node.data = visible;
    }
    rendered = count;
  }

  function finish() {
    cancelAnimationFrame(frame);
    render(length);
    code.classList.remove('is-typing');
    onComplete();
  }

  function start() {
    cancelAnimationFrame(frame);
    if (reducedMotion.matches) {
      finish();
      return;
    }
    render(0);
    code.classList.add('is-typing');
    const begun = performance.now();
    function advance(now) {
      const count = Math.min(length, Math.max(0, 1 + Math.floor((now - begun) / interval)));
      render(count);
      if (count < length) frame = requestAnimationFrame(advance);
      else finish();
    }
    frame = requestAnimationFrame(advance);
  }

  return { start, finish };
}

const sceneNames = {
  laptop: 'Code on the laptop',
  atlas: 'Europe · Spain',
  notebook: 'Read the notebook',
};

sceneControls.addEventListener('click', event => {
  const button = event.target.closest('[data-object]');
  if (!button) return;
  hidePreview();
  sceneTrigger = button;
  const object = button.dataset.object;
  sceneTitle.textContent = sceneNames[object];
  for (const panel of scenePanels) {
    panel.hidden = panel.dataset.view !== object;
  }
  sceneDialog.showModal();
  if (object === 'laptop') {
    showCodeButton.hidden = reducedMotion.matches;
    laptopTyping.start();
  }
});

sceneDialog.addEventListener('close', () => {
  laptopTyping.finish();
  if (sceneTrigger && !sceneTrigger.closest('[hidden]')) {
    sceneTrigger.focus({ preventScroll: true });
  }
});
window.addEventListener('hashchange', () => {
  hidePreview();
  if (sceneDialog.open) sceneDialog.close();
});

const codeWindow = sceneDialog.querySelector('.code-window');
const codeSample = codeWindow.querySelector('code');
const previewCode = scenePreview.querySelector('code');
const showCodeButton = sceneDialog.querySelector('[data-code-complete]');
previewCode.textContent = codeSample.textContent.split('\n').slice(0, 4).join('\n');
const previewTyping = createTypewriter(previewCode, 21);
const laptopTyping = createTypewriter(codeSample, 17, () => {
  if (document.activeElement === showCodeButton) codeWindow.focus({ preventScroll: true });
  showCodeButton.hidden = true;
});
showCodeButton.addEventListener('click', () => {
  laptopTyping.finish();
  codeWindow.focus({ preventScroll: true });
});
reducedMotion.addEventListener('change', event => {
  if (event.matches) {
    previewTyping.finish();
    laptopTyping.finish();
  }
});
const codeButtons = [...sceneDialog.querySelectorAll('[data-code-step]')];
let codeSize = 1;

for (const button of codeButtons) {
  button.addEventListener('click', () => {
    const nextSize = codeSize + Number(button.dataset.codeStep) * 0.125;
    if (nextSize < 0.875 || nextSize > 1.5) return;
    codeSize = nextSize;
    codeWindow.style.fontSize = `${codeSize}rem`;
    for (const control of codeButtons) {
      const bound = Number(control.dataset.codeStep) < 0 ? 0.875 : 1.5;
      control.setAttribute('aria-disabled', String(codeSize === bound));
    }
  });
}

const notebook = sceneDialog.querySelector('.notebook');
const pages = [...notebook.querySelectorAll('.notebook-page')];
const pageButtons = [...sceneDialog.querySelectorAll('[data-page-step]')];
const pageCount = sceneDialog.querySelector('.notebook-count');
let currentPage = 0;
let pageSwipe;

function showNotebookPage(direction) {
  const next = currentPage + direction;
  if (next < 0 || next >= pages.length) return;

  for (const page of pages) {
    for (const animation of page.getAnimations()) animation.cancel();
    page.hidden = page !== pages[next];
  }
  currentPage = next;
  pageCount.textContent = `Page ${currentPage + 1} of ${pages.length}`;
  pageButtons[0].setAttribute('aria-disabled', String(currentPage === 0));
  pageButtons[1].setAttribute('aria-disabled', String(currentPage === pages.length - 1));

  if (direction && !reducedMotion.matches) {
    const page = pages[currentPage];
    page.style.transformOrigin = direction > 0 ? 'left center' : 'right center';
    page.animate([
      { transform: `rotateY(${direction * -72}deg)`, opacity: 0.55 },
      { transform: 'rotateY(0)', opacity: 1 },
    ], { duration: 440, easing: 'cubic-bezier(.16,1,.3,1)' });
  }
}

for (const button of pageButtons) {
  button.addEventListener('click', () => showNotebookPage(Number(button.dataset.pageStep)));
}
notebook.addEventListener('pointerdown', event => {
  if (event.pointerType === 'touch' && event.isPrimary) {
    pageSwipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }
});
notebook.addEventListener('pointerup', event => {
  if (pageSwipe?.id !== event.pointerId) return;
  const horizontal = event.clientX - pageSwipe.x;
  const vertical = event.clientY - pageSwipe.y;
  pageSwipe = undefined;
  if (Math.abs(horizontal) >= 45 && Math.abs(horizontal) > Math.abs(vertical)) {
    showNotebookPage(horizontal < 0 ? 1 : -1);
  }
});
notebook.addEventListener('pointercancel', () => { pageSwipe = undefined; });
showNotebookPage(0);

function showPreview(object) {
  clearTimeout(previewTimeout);
  if (sceneDialog.open || (!scenePreview.hidden && scenePreview.dataset.preview === object)) return;
  scenePreview.dataset.preview = object;
  for (const panel of previewPanels) {
    panel.hidden = panel.dataset.peek !== object;
  }
  if (object === 'notebook') {
    const page = pages[currentPage];
    const preview = scenePreview.querySelector('[data-peek="notebook"]');
    preview.querySelector('strong').textContent = page.querySelector('h3').textContent;
    preview.querySelector('p').textContent = page.querySelector('p').textContent;
  }
  scenePreview.hidden = false;
  if (object === 'laptop') previewTyping.start();
  else previewTyping.finish();
}

function hidePreview() {
  clearTimeout(previewTimeout);
  scenePreview.hidden = true;
  previewTyping.finish();
}

function schedulePreviewClose() {
  clearTimeout(previewTimeout);
  previewTimeout = window.setTimeout(hidePreview, 220);
}

for (const button of sceneControls.querySelectorAll('[data-object]')) {
  button.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'touch') showPreview(button.dataset.object);
  });
  button.addEventListener('pointerleave', schedulePreviewClose);
  button.addEventListener('focus', () => {
    if (button.matches(':focus-visible')) showPreview(button.dataset.object);
  });
  button.addEventListener('blur', schedulePreviewClose);
}
scenePreview.addEventListener('pointerenter', () => clearTimeout(previewTimeout));
scenePreview.addEventListener('pointerleave', schedulePreviewClose);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !sceneDialog.open) hidePreview();
});

const atlas = sceneDialog.querySelector('.atlas-window');
const atlasLayer = atlas.querySelector('.atlas-layer');
const atlasControls = sceneDialog.querySelector('.atlas-controls');
const atlasZoomButtons = [...atlasControls.querySelectorAll('[data-map-zoom]')];
const initialAtlas = { x: 14, y: -22, scale: 1.5 };
const atlasPosition = { ...initialAtlas };
let atlasDrag;

function updateAtlas() {
  const limit = (atlasPosition.scale - 1) * 50;
  atlasPosition.x = Math.min(limit, Math.max(-limit, atlasPosition.x));
  atlasPosition.y = Math.min(limit, Math.max(-limit, atlasPosition.y));
  atlasLayer.style.transform = `translate(${atlasPosition.x}%, ${atlasPosition.y}%) scale(${atlasPosition.scale})`;
  for (const button of atlasZoomButtons) {
    const bound = Number(button.dataset.mapZoom) < 0 ? 1 : 2;
    button.setAttribute('aria-disabled', String(atlasPosition.scale === bound));
  }
}

const arrowDirections = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

function panAtlas(x, y) {
  atlasPosition.x += x * 10;
  atlasPosition.y += y * 10;
  updateAtlas();
}

function zoomAtlas(direction) {
  atlasPosition.scale = Math.min(2, Math.max(1, atlasPosition.scale + direction * 0.25));
  updateAtlas();
}

atlasControls.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.mapPan) {
    panAtlas(...button.dataset.mapPan.split(',').map(Number));
  } else if (button.dataset.mapZoom) {
    zoomAtlas(Number(button.dataset.mapZoom));
  } else {
    Object.assign(atlasPosition, initialAtlas);
    updateAtlas();
  }
});

atlas.addEventListener('keydown', event => {
  if (event.key in arrowDirections) {
    event.preventDefault();
    panAtlas(...arrowDirections[event.key]);
  } else if (event.key === '+' || event.key === '-' || event.key === '=') {
    event.preventDefault();
    zoomAtlas(event.key === '-' ? -1 : 1);
  }
});

atlas.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  const { width, height } = atlas.getBoundingClientRect();
  atlasDrag = {
    id: event.pointerId, width, height,
    x: atlasPosition.x, y: atlasPosition.y,
    startX: event.clientX, startY: event.clientY,
  };
  atlas.setPointerCapture(event.pointerId);
  atlas.dataset.dragging = '';
});

atlas.addEventListener('pointermove', event => {
  if (!atlasDrag || event.pointerId !== atlasDrag.id) return;
  atlasPosition.x = atlasDrag.x + 100 * (event.clientX - atlasDrag.startX) / atlasDrag.width;
  atlasPosition.y = atlasDrag.y + 100 * (event.clientY - atlasDrag.startY) / atlasDrag.height;
  updateAtlas();
});

atlas.addEventListener('lostpointercapture', () => {
  atlasDrag = undefined;
  delete atlas.dataset.dragging;
});

updateAtlas();
sceneControls.hidden = typeof sceneDialog.showModal !== 'function';
