const main = document.querySelector('#main');
const topics = [...main.querySelectorAll('[data-topic]')];
const links = [...document.querySelectorAll('.topic-dock a')];
const profileGrid = main.querySelector('.profile-grid');
let activeTopic;

function showTopic(scroll = true) {
  const target = document.getElementById(location.hash.slice(1));
  if (target === main && activeTopic) return;

  const topic = target?.closest('[data-topic]') ?? topics[0];
  const moveFocus = activeTopic && activeTopic !== topic &&
    activeTopic.contains(document.activeElement);

  for (const section of topics) {
    section.hidden = section !== topic;
  }
  profileGrid.hidden = !profileGrid.contains(topic);
  for (const link of links) {
    if (link.hash === `#${topic.id}`) {
      link.setAttribute('aria-current', 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  }
  activeTopic = topic;

  if (moveFocus) {
    const heading = topic.querySelector('h1, h2');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
  if (scroll) {
    if (target && topic.contains(target) && target !== topic) {
      target.scrollIntoView({ behavior: 'instant', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }
}

main.classList.add('single-topic');
showTopic(Boolean(location.hash));
window.addEventListener('hashchange', () => showTopic());

document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
  main.scrollIntoView({ behavior: 'instant', block: 'start' });
});
