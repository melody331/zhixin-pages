const avatar = document.querySelector('[data-avatar]');
const [defaultAvatar, ...hoverAvatars] = avatar.querySelectorAll(':scope > img');
const avatarReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const readyAvatars = Promise.allSettled(hoverAvatars.map(image => image.decode()));
let hoverSession = 0;
let nextAvatarIndex = 0;
let visibleAvatar = defaultAvatar;

function showAvatar(image) {
  visibleAvatar.hidden = true;
  image.hidden = false;
  visibleAvatar = image;
}

avatar.addEventListener('pointerenter', async event => {
  if (event.pointerType !== 'mouse' || avatarReducedMotion.matches) return;
  const session = ++hoverSession;
  const decoded = await readyAvatars;
  if (session !== hoverSession || avatarReducedMotion.matches) return;
  const frames = hoverAvatars.filter((_, index) => decoded[index].status === 'fulfilled');
  if (!frames.length) return;
  showAvatar(frames[nextAvatarIndex]);
  nextAvatarIndex = (nextAvatarIndex + 1) % frames.length;
});

avatar.addEventListener('pointerleave', () => {
  hoverSession++;
  showAvatar(defaultAvatar);
});
avatarReducedMotion.addEventListener('change', () => {
  hoverSession++;
  showAvatar(defaultAvatar);
});

function setupPortraitInteraction(portrait) {
  const card = portrait.querySelector('.portrait-card');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const horizontal = { value: 0, target: 0, velocity: 0 };
  const vertical = { value: 0, target: 0, velocity: 0 };
  const axes = [horizontal, vertical];
  const tilt = 12;
  let parallax = Math.min(8, portrait.clientWidth * .032);
  let light = 0;
  let lightTarget = 0;
  let frame = 0;
  let lastTime = 0;

  function paint() {
    const x = horizontal.value;
    const y = vertical.value;
    const style = card.style;
    style.setProperty('--portrait-tilt-x', y * tilt + 'deg');
    style.setProperty('--portrait-tilt-y', -x * tilt + 'deg');
    style.setProperty('--portrait-shift-x', x * parallax + 'px');
    style.setProperty('--portrait-shift-y', y * parallax + 'px');
    style.setProperty('--portrait-scale', 1 + Math.max(Math.abs(x), Math.abs(y)) * .075);
    style.setProperty('--portrait-light-x', (x + 1) * 50 + '%');
    style.setProperty('--portrait-light-y', (y + 1) * 50 + '%');
    style.setProperty('--portrait-light', light);
  }

  function animate(now) {
    const elapsed = Math.max(0, Math.min(.05, (now - lastTime) / 1000));
    lastTime = now;
    const steps = Math.max(1, Math.ceil(elapsed * 120));
    const step = elapsed / steps;
    for (let i = 0; i < steps; i++) {
      for (const axis of axes) {
        axis.velocity += (120 * (axis.target - axis.value) - 22 * axis.velocity) * step;
        axis.value += axis.velocity * step;
      }
    }
    light += (lightTarget - light) * (1 - Math.exp(-elapsed / .15));
    const moving = Math.abs(lightTarget - light) > .002 ||
      axes.some(axis => Math.abs(axis.target - axis.value) > .001 || Math.abs(axis.velocity) > .002);
    frame = moving ? requestAnimationFrame(animate) : 0;
    if (!moving) {
      for (const axis of axes) {
        axis.value = axis.target;
        axis.velocity = 0;
      }
      light = lightTarget;
    }
    paint();
  }

  function wake() {
    if (frame || motion.matches) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(animate);
  }

  function release() {
    horizontal.target = vertical.target = lightTarget = 0;
    wake();
  }

  const normalize = (position, start, size) => Math.max(-1, Math.min(1, 2 * (position - start) / size - 1));
  portrait.addEventListener('pointermove', event => {
    if (motion.matches || event.pointerType === 'touch') return;
    const { left, top, width, height } = portrait.getBoundingClientRect();
    parallax = Math.min(8, width * .032);
    horizontal.target = normalize(event.clientX, left, width);
    vertical.target = normalize(event.clientY, top, height);
    lightTarget = 1;
    wake();
  });
  portrait.addEventListener('pointerleave', release);
  window.addEventListener('blur', release);
  motion.addEventListener('change', () => {
    cancelAnimationFrame(frame);
    frame = 0;
    for (const axis of axes) axis.value = axis.target = axis.velocity = 0;
    light = lightTarget = 0;
    paint();
  });

  const intro = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    intro.disconnect();
    if (motion.matches || frame || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    horizontal.value = .24;
    vertical.value = -.18;
    light = .55;
    paint();
    wake();
  }, { threshold: .55 });
  intro.observe(portrait);
}

setupPortraitInteraction(document.querySelector('.portrait'));

const header = document.querySelector('.header');
const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.navigation');
const navLinks = [...navigation.querySelectorAll('a')];
const navSections = navLinks.map(link => document.querySelector(link.hash));
const desktop = window.matchMedia('(min-width: 821px)');

function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
}

function updateNavigation() {
  const active = navSections.findLast(section => section.getBoundingClientRect().top <= header.offsetHeight + 38);
  navLinks.forEach(link => {
    if (active && link.hash === '#' + active.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

menu.addEventListener('click', () => {
  const expanded = menu.getAttribute('aria-expanded') === 'true';
  menu.setAttribute('aria-expanded', String(!expanded));
});
header.querySelector('.brand').addEventListener('click', closeMenu);
navLinks.forEach(link => link.addEventListener('click', () => {
  if (!desktop.matches) {
    closeMenu();
    menu.focus({ preventScroll: true });
  }
}));
document.addEventListener('click', event => {
  if (!header.contains(event.target)) closeMenu();
});
header.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus();
  }
});
desktop.addEventListener('change', closeMenu);
window.addEventListener('scroll', updateNavigation, { passive: true });
window.addEventListener('resize', updateNavigation);
updateNavigation();

const workDialog = document.querySelector('#work-dialog');
const workTitle = document.querySelector('#work-title');
const workCount = document.querySelector('#work-count');
const workImage = document.querySelector('#work-full');
const viewport = document.querySelector('.work-viewport');
const posterCards = [...document.querySelectorAll('[data-poster]')];
const posterWorks = posterCards.map(card => {
  const image = card.querySelector('img');
  return {
    title: card.dataset.title,
    file: card.dataset.poster,
    width: image.getAttribute('width'),
    height: image.getAttribute('height'),
  };
});
setupHeroTrail(document.querySelector('.hero-scene'), [
  ...campaignWorks.map(({ cover }) => cover),
  ...posterCards.map(card => card.querySelector('img').getAttribute('src')).filter(src => src.endsWith('-thumb.jpg')),
]);
let works = posterWorks;
let workIndex = 0;

function showWork(index) {
  workIndex = (index + works.length) % works.length;
  const work = works[workIndex];
  workTitle.textContent = work.title;
  workCount.textContent = (workIndex + 1) + ' / ' + works.length;
  workImage.alt = work.title;
  workImage.width = work.width;
  workImage.height = work.height;
  workImage.src = work.file;
  viewport.scrollTop = 0;
}

function openWork(items, index) {
  works = items;
  showWork(index);
  workDialog.showModal();
}

posterCards.forEach((card, index) => {
  card.addEventListener('click', () => openWork(posterWorks, index));
});

const campaignStage = document.querySelector('#campaign-stage');
const campaignCount = document.querySelector('#campaign-count');
const campaignName = document.querySelector('#campaign-name');
const campaignLength = campaignWorks.length;
const campaignMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const firstCampaignCard = campaignStage.querySelector('.campaign-card');
const campaignCards = campaignWorks.map(({ title }, index) => {
  const button = index === 0 ? firstCampaignCard : firstCampaignCard.cloneNode(true);
  const image = button.querySelector('img');
  button.dataset.campaignIndex = index;
  button.setAttribute('aria-label', '查看' + title + '全图');
  if (index !== 0) {
    image.removeAttribute('src');
    campaignStage.append(button);
  }
  return { button, image };
});
let campaignWidth;
let campaignStep;
let campaignReach;
let campaignPosition = 0;
let campaignTarget = 0;
let campaignSelected = -1;
let campaignFrame = 0;
let campaignWheelTimer;
let campaignWheelPosition;
let campaignDrag;
let suppressCampaignClick = false;

function campaignIndex(position) {
  return ((position % campaignLength) + campaignLength) % campaignLength;
}

function campaignDistance(index, position) {
  const distance = campaignIndex(index - position);
  return distance > campaignLength / 2 ? distance - campaignLength : distance;
}

function drawCampaignCards() {
  campaignCards.forEach(({ button, image }, index) => {
    const offset = campaignDistance(index, campaignPosition) * campaignStep;
    const shown = Math.abs(offset) < campaignReach;
    button.style.visibility = shown ? 'visible' : 'hidden';
    if (!shown) return;
    if (!image.hasAttribute('src')) image.src = campaignWorks[index].cover;
    const bend = campaignMotion.matches ? 0 : Math.sign(offset) * Math.min(1, Math.abs(offset) / campaignStep) ** 2;
    button.style.transform = 'translate3d(' + offset + 'px, 0, 0) perspective(' + campaignWidth * 1.9 +
      'px) rotateY(' + 22 * bend + 'deg) skewY(' + (-7 * bend) + 'deg)';
  });
}

function updateCampaignSelection() {
  const active = campaignIndex(Math.round(campaignPosition));
  if (active === campaignSelected) return;
  const focused = campaignCards.some(({ button }) => button === document.activeElement);
  campaignCards.forEach(({ button }, index) => {
    button.tabIndex = index === active ? 0 : -1;
    if (index === active) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  });
  if (focused) campaignCards[active].button.focus({ preventScroll: true });
  campaignSelected = active;
  campaignCount.textContent = String(active + 1).padStart(2, '0') + ' / ' + campaignLength;
  campaignName.textContent = campaignWorks[active].title;
}

function paintCampaign() {
  drawCampaignCards();
  updateCampaignSelection();
}

function animateCampaignTo(target, onSettled) {
  cancelAnimationFrame(campaignFrame);
  campaignTarget = target;
  const start = campaignPosition;
  const begin = performance.now();
  const duration = 475 + Math.min(240, Math.abs(target - start) * 60);
  const advance = now => {
    const progress = campaignMotion.matches ? 1 : Math.min(1, (now - begin) / duration);
    const t = 8 * progress;
    const remainder = progress === 1 ? 0 : (1 + t) * Math.exp(-t);
    campaignPosition = target + (start - target) * remainder;
    paintCampaign();
    campaignFrame = progress < 1 ? requestAnimationFrame(advance) : 0;
    if (progress === 1) onSettled?.();
  };
  advance(begin);
}

function selectCampaign(target, onSettled) {
  clearTimeout(campaignWheelTimer);
  campaignWheelPosition = undefined;
  animateCampaignTo(target, onSettled);
}

function resizeCampaignRail() {
  campaignWidth = parseFloat(getComputedStyle(firstCampaignCard).width);
  campaignStep = campaignWidth + parseFloat(getComputedStyle(campaignStage).columnGap);
  campaignReach = (campaignStage.clientWidth + campaignWidth) / 2 + 32;
  paintCampaign();
}

new ResizeObserver(resizeCampaignRail).observe(campaignStage);
resizeCampaignRail();

campaignStage.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 };
  const step = steps[event.key];
  if (!step && event.key !== 'Home' && event.key !== 'End') return;
  event.preventDefault();
  const current = Math.round(campaignTarget);
  const index = event.key === 'End' ? campaignLength - 1 : 0;
  selectCampaign(current + (step || campaignDistance(index, current)));
});

campaignStage.addEventListener('click', event => {
  const card = event.target.closest('[data-campaign-index]');
  if (!card || (suppressCampaignClick && event.detail > 0)) return;
  const index = Number(card.dataset.campaignIndex);
  const current = Math.round(campaignPosition);
  const target = current + campaignDistance(index, current);
  if (Math.abs(campaignPosition - target) < 0.01) openWork(campaignWorks, index);
  else selectCampaign(target, () => openWork(campaignWorks, index));
});

campaignStage.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  suppressCampaignClick = false;
  campaignDrag = { id: event.pointerId, x: event.clientX, y: event.clientY, samples: [], moved: false };
});

campaignStage.addEventListener('pointermove', event => {
  if (campaignDrag?.id !== event.pointerId) return;
  const dx = event.clientX - campaignDrag.x;
  if (!campaignDrag.moved) {
    if (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(event.clientY - campaignDrag.y)) return;
    clearTimeout(campaignWheelTimer);
    campaignWheelPosition = undefined;
    cancelAnimationFrame(campaignFrame);
    campaignFrame = 0;
    campaignDrag.moved = true;
    campaignDrag.start = campaignPosition;
    campaignStage.setPointerCapture(event.pointerId);
    campaignStage.classList.add('is-dragging');
  }
  const now = performance.now();
  campaignDrag.position = campaignDrag.start - dx / campaignStep;
  campaignDrag.samples = campaignDrag.samples.filter(sample => now - sample.time < 110);
  campaignDrag.samples.push({ x: event.clientX, time: now });
  if (!campaignMotion.matches && !campaignFrame) {
    campaignFrame = requestAnimationFrame(() => {
      campaignFrame = 0;
      campaignPosition = campaignDrag.position;
      paintCampaign();
    });
  }
});

function finishCampaignDrag(event) {
  if (campaignDrag?.id !== event.pointerId) return;
  const drag = campaignDrag;
  campaignDrag = null;
  if (!drag.moved) return;
  suppressCampaignClick = true;
  campaignStage.classList.remove('is-dragging');
  const first = drag.samples[0];
  const last = drag.samples.at(-1);
  const canGlide = event.type === 'pointerup' && !campaignMotion.matches &&
    last.time > first.time && performance.now() - last.time < 80;
  const glide = canGlide ? (first.x - last.x) / (last.time - first.time) * 260 / campaignStep : 0;
  let landing = Math.round(drag.position + Math.max(-2, Math.min(2, glide)));
  const travel = drag.position - drag.start;
  if (event.type === 'pointerup' && landing === Math.round(drag.start) && Math.abs(travel) > 0.18) {
    landing += Math.sign(travel);
  }
  selectCampaign(landing);
}

campaignStage.addEventListener('pointerup', finishCampaignDrag);
campaignStage.addEventListener('pointercancel', finishCampaignDrag);
campaignStage.addEventListener('lostpointercapture', event => {
  if (event.target === campaignStage) finishCampaignDrag(event);
});
campaignStage.addEventListener('pointerleave', () => {
  if (campaignDrag && !campaignDrag.moved) campaignDrag = null;
});

campaignStage.addEventListener('wheel', event => {
  if (event.ctrlKey || campaignDrag?.moved) return;
  const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
  // Leave vertical page scrolling available unless the rail itself has focus.
  if (!horizontal && !event.shiftKey && !campaignStage.contains(document.activeElement)) return;
  event.preventDefault();
  const delta = horizontal ? event.deltaX : event.deltaY;
  const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? campaignStage.clientHeight : 1;
  const step = Math.max(-1, Math.min(1, delta * units / campaignStep * 1.6));
  campaignWheelPosition = (campaignWheelPosition ?? campaignPosition) + step;
  clearTimeout(campaignWheelTimer);
  const landing = Math.round(campaignWheelPosition);
  animateCampaignTo(campaignMotion.matches ? landing : campaignWheelPosition);
  campaignWheelTimer = setTimeout(() => selectCampaign(landing), 145);
}, { passive: false });

document.querySelector('#work-prev').addEventListener('click', () => showWork(workIndex - 1));
document.querySelector('#work-next').addEventListener('click', () => showWork(workIndex + 1));
workDialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    showWork(workIndex + (event.key === 'ArrowRight' ? 1 : -1));
  }
});

for (const dialog of [workDialog]) {
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    const outside = event.clientX < bounds.left || event.clientX > bounds.right
      || event.clientY < bounds.top || event.clientY > bounds.bottom;
    if (outside) dialog.close();
  });
}
