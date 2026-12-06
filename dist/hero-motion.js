(() => {
  const root = document.documentElement;
  const surface = document.querySelector('#hero-surface');
  const scene = surface.querySelector('.hero-scene');
  const art = surface.querySelector('.hero-art');
  const words = [...art.querySelectorAll('.hero-word')];
  const decorations = [...art.querySelectorAll(':scope > img')];
  const avatar = art.querySelector('.avatar');
  const portraitImages = [...avatar.querySelectorAll(':scope > img')];
  const blurredImages = [...avatar.querySelectorAll('.hero-portrait-blurs img')];
  const actions = scene.querySelector('.hero-actions');
  const paper = scene.querySelector('.hero-scene-paper');
  const pagePaper = document.querySelector('.paper');
  const header = document.querySelector('.header');
  const whiteout = scene.querySelector('.hero-whiteout');
  const ring = document.querySelector('.site-cursor-ring');
  const ringFill = ring.querySelector('span');
  const dot = document.querySelector('.site-cursor-dot');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const narrowPaper = window.matchMedia('(max-width: 580px)');
  const depths = [20, 44, 32, 60, 52, 70];
  const blurLevels = [0, 4, 8, 14];
  const pointer = { x: 0, y: 0, sceneX: 0, sceneY: 0, scale: 1 };
  const target = { ...pointer };
  const pointerKeys = Object.keys(pointer);
  let frame = 0;
  let cursorActive = false;
  let previousProgress;
  let refreshCursorTarget = false;

  const clamp = (number, min = 0, max = 1) => Math.max(min, Math.min(max, number));
  const tween = (value, goal, threshold) => Math.abs(value - goal) <= threshold ? goal : value + (goal - value) * .085;
  const smooth = value => value * value * (3 - 2 * value);
  const move = (element, x, y, extra = '') => {
    element.style.transform = `translate3d(${x}px,${y}px,0) ${extra}`;
  };

  function alignPaper() {
    // Both layers sample the same paper image at the navigation edge.
    const page = pagePaper.getBoundingClientRect();
    const scaledWidth = page.height * 1460 / 4096;
    const width = narrowPaper.matches ? scaledWidth : Math.max(page.width, scaledWidth);
    root.style.setProperty('--paper-render-width', `${width}px`);
    paper.style.setProperty('--hero-paper-origin', `${page.top - surface.getBoundingClientRect().top + 1}px`);
  }

  function drawHero() {
    const span = Math.max(1, surface.offsetHeight - scene.offsetHeight);
    const progress = clamp(-surface.getBoundingClientRect().top / span);
    if (progress === 1 && previousProgress === 1) return;
    previousProgress = progress;
    const flight = clamp(progress / .85) ** 1.6;
    const titleOpacity = 1 - smooth(clamp((progress - .5) / .35));
    const supportingOpacity = 1 - smooth(clamp((progress - .12) / .37));

    words.forEach((word, index) => {
      const direction = index === 0 ? -1 : 1;
      move(word, -pointer.sceneX * 12 + direction * innerWidth * .76 * flight, -pointer.sceneY * 12, `rotate(${direction * 7 * flight}deg)`);
      word.style.opacity = titleOpacity;
    });
    decorations.forEach((decoration, index) => {
      const depth = depths[index];
      move(decoration, pointer.sceneX * depth, pointer.sceneY * depth);
      decoration.style.opacity = titleOpacity;
    });
    const paperDepth = 2 * (1 - smooth(clamp((progress - .55) / .35)));
    const paperX = pointer.sceneX * paperDepth;
    const paperY = pointer.sceneY * paperDepth;
    move(paper, paperX, paperY);
    pagePaper.style.setProperty('--paper-movement', `translate3d(${paperX}px,${paperY}px,0)`);
    move(avatar, pointer.sceneX * 36, pointer.sceneY * 36, `scale(${1 + .75 * (1 - (1 - progress) ** 1.45)})`);
    const blur = 14 * clamp((progress - .6) / .4) ** 3;
    const levels = blurLevels.map((level, index) => {
      if (blur === level) return 1;
      const nearby = blur < level ? blurLevels[index - 1] : blurLevels[index + 1];
      return nearby === undefined ? 0 : clamp(1 - Math.abs(blur - level) / Math.abs(level - nearby));
    });
    portraitImages.forEach(image => { image.style.opacity = levels[0]; });
    blurredImages.forEach((image, index) => { image.style.opacity = levels[index + 1]; });
    avatar.inert = progress > .1;
    actions.inert = progress >= .49;
    actions.style.opacity = supportingOpacity;
    whiteout.style.opacity = smooth(clamp((progress - .52) / .36));
    scene.style.opacity = 1 - smooth(clamp((progress - .9) / .1));
    scene.inert = progress >= .995;
  }

  function render() {
    frame = 0;
    if (reduced.matches) return;
    if (cursorActive && refreshCursorTarget) {
      const underPointer = document.elementFromPoint(target.x, target.y);
      target.scale = underPointer?.closest('a, button, .work-card') ? 58 / 34 : 1;
    }
    refreshCursorTarget = false;
    for (const key of pointerKeys) {
      const threshold = key === 'x' || key === 'y' ? .1 : .0005;
      pointer[key] = tween(pointer[key], target[key], threshold);
    }
    drawHero();
    if (cursorActive) {
      move(ring, pointer.x - 17, pointer.y - 17, `scale(${pointer.scale})`);
      move(dot, pointer.x - 3, pointer.y - 3);
      ringFill.style.opacity = clamp((pointer.scale - 1) / (58 / 34 - 1));
    }
    if (pointerKeys.some(key => pointer[key] !== target[key])) schedule();
  }

  function schedule() {
    if (!frame && !reduced.matches) frame = window.requestAnimationFrame(render);
  }

  function leavePointer() {
    cursorActive = false;
    root.classList.remove('custom-cursor-active');
    target.sceneX = target.sceneY = 0;
    target.scale = 1;
    schedule();
  }

  function applyMotionPreference() {
    root.classList.toggle('hero-motion', !reduced.matches);
    previousProgress = undefined;
    if (!reduced.matches) {
      alignPaper();
      schedule();
      return;
    }
    leavePointer();
    for (const element of [scene, ...words, ...decorations, avatar, paper, actions, whiteout, ...portraitImages, ...blurredImages]) {
      element.style.removeProperty('transform');
      element.style.removeProperty('opacity');
    }
    scene.inert = actions.inert = avatar.inert = false;
  }

  document.addEventListener('pointermove', event => {
    if (reduced.matches || !finePointer.matches || event.pointerType !== 'mouse') return;
    target.x = event.clientX;
    target.y = event.clientY;
    target.sceneX = clamp(event.clientX / innerWidth * 2 - 1, -1, 1);
    target.sceneY = clamp(event.clientY / innerHeight * 2 - 1, -1, 1);
    target.scale = event.target.closest('a, button, .work-card') ? 58 / 34 : 1;
    if (!cursorActive) {
      pointer.x = target.x;
      pointer.y = target.y;
      cursorActive = true;
      root.classList.add('custom-cursor-active');
    }
    schedule();
  }, { passive: true });
  root.addEventListener('pointerleave', leavePointer);
  window.addEventListener('blur', leavePointer);
  window.addEventListener('scroll', () => {
    refreshCursorTarget = true;
    schedule();
  }, { passive: true });
  const paperLayout = new ResizeObserver(() => {
    if (!reduced.matches) alignPaper();
  });
  paperLayout.observe(pagePaper);
  paperLayout.observe(header);
  narrowPaper.addEventListener('change', alignPaper);
  window.addEventListener('resize', schedule);
  finePointer.addEventListener('change', leavePointer);
  reduced.addEventListener('change', applyMotionPreference);
  applyMotionPreference();
})();
