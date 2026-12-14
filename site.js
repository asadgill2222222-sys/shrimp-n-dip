'use strict';
const find = (selector, parent = document) => parent.querySelector(selector);
const hero = find('.hero');
const header = find('header');
const chat = find('a.float');
const alternative = find('source[data-wide-alt]', hero);
if (alternative) {
  const media = matchMedia(alternative.media);
  const image = find('img', hero);
  const syncDescription = () => {
    image.alt = media.matches ? alternative.dataset.wideAlt : image.parentElement.dataset.alt;
  };
  syncDescription();
  media.addEventListener('change', syncDescription);
}
// Use the observer's layout snapshot, including after navigation to a fragment.
new IntersectionObserver(entries => {
  const reading = entries.at(-1).boundingClientRect.bottom <= 0;
  header.classList.toggle('past-hero', reading);
  if (chat && chat.hidden === reading) {
    chat.hidden = !reading;
    chat.inert = !reading;
  }
}, {threshold:[0,Number.EPSILON]}).observe(hero);

function viewer(box, reset) {
  let source;
  const controls = () => Array.from(box.querySelectorAll('button:enabled, a[href]'));
  box.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const items = controls();
    const end = event.shiftKey ? items[0] : items.at(-1);
    if (document.activeElement !== end) return;
    event.preventDefault();
    (event.shiftKey ? items.at(-1) : items[0]).focus();
  });
  find('button', box).addEventListener('click', () => box.close());
  box.addEventListener('click', event => {
    if (event.target !== box) return;
    const r = box.getBoundingClientRect();
    if (event.clientX < r.left || event.clientY < r.top ||
        event.clientX > r.right || event.clientY > r.bottom) box.close();
  });
  box.addEventListener('close', () => {
    reset?.();
    source.setAttribute('aria-expanded','false');
    source.focus({preventScroll:true});
  });
  return trigger => {
    source = trigger;
    trigger.setAttribute('aria-expanded','true');
    box.showModal();
    box.scrollTop = 0;
    (find('a', box) || controls()[0]).focus({preventScroll:true});
  };
}

const displayMenu = viewer(find('#menu'));
find('.toggle').onclick = event => displayMenu(event.currentTarget);

const notes = find('.reel');
if (notes) {
  const controls = find('.paging');
  const backwards = find('.prev', controls);
  const forwards = find('.next', controls);
  const slides = [...notes.children];
  function updatePaging() {
    const {scrollLeft, scrollWidth, clientWidth} = notes;
    backwards.disabled = scrollLeft < 2;
    forwards.disabled = scrollWidth - clientWidth - scrollLeft < 2;
  }
  function slideBy(direction) {
    const step = slides[1].offsetLeft - slides[0].offsetLeft;
    const index = Math.round(notes.scrollLeft / step) + direction;
    notes.scrollTo({left:index * step,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  backwards.onclick = () => slideBy(-1);
  forwards.onclick = () => slideBy(1);
  notes.addEventListener('scroll',updatePaging,{passive:true});
  new ResizeObserver(updatePaging).observe(notes);
}

// Move the same photograph into the viewer and put it back in its own frame.
const album = find('#album');
if (album) {
  const frames = [...document.querySelectorAll('.gallery figure')].map(figure => ({
    image:find('picture',figure), button:find('.zoom',figure), text:find('figcaption',figure).textContent,
    sources:[...figure.querySelectorAll('source, img')].map(el => [el, el.sizes])
  }));
  let current;
  function putBack() {
    if (current) {
      current.button.before(current.image);
      for (const [el, sizes] of current.sources) el.sizes = sizes;
      current = null;
    }
  }
  const openViewer = viewer(album,putBack);
  function select(i) {
    putBack();
    current = frames[(i + frames.length) % frames.length];
    for (const [el] of current.sources) el.sizes = '(min-width: 800px) 800px, 100vw';
    find('.view',album).append(current.image);
    find('p',album).textContent = current.text;
  }
  function move(direction) { select(frames.indexOf(current)+direction); }
  frames.forEach(({button},i) => {
    button.onclick = () => {select(i); openViewer(button);};
  });
  find('.next',album).onclick = () => move(1);
  find('.prev',album).onclick = () => move(-1);
  album.addEventListener('keydown',event => {
    if (event.key === 'ArrowLeft') move(-1);
    if (event.key === 'ArrowRight') move(1);
  });
}
