function setupHeroTrail(surface, photoSources) {
  const layer = surface.querySelector('.hero-trail');
  const art = surface.querySelector('.hero-art');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const photoMode = window.matchMedia('(width > 1440px)');
  const star = new Image();
  star.alt = '';
  star.decoding = 'async';
  star.draggable = false;
  star.src = 'assets/imgChecker1.svg';
  let previous;
  let lastPhoto = -1;
  let loading = 0;
  let gesture = 0;

  function resetPointer() {
    previous = undefined;
    gesture++;
  }

  function clearTrail() {
    resetPointer();
    if (layer.firstElementChild) layer.replaceChildren();
  }

  function showTrail(image, point, dx, dy, distance) {
    const bounds = surface.getBoundingClientRect();
    const isPhoto = image.hasAttribute('data-photo');
    const source = isPhoto ? image : star;
    const ratio = source.naturalWidth / source.naturalHeight;
    const visibleHeight = isPhoto ? Math.min(bounds.height, innerHeight - bounds.top) : bounds.height;
    if (visibleHeight <= 0) return;
    const size = isPhoto ? Math.min(180, visibleHeight * 0.72) : Math.min(54, bounds.width * 0.1, bounds.height * 0.72);
    const width = isPhoto ? size * Math.min(1, ratio) : size * ratio;
    const height = isPhoto ? size / Math.max(1, ratio) : size;
    const keepInside = (position, length, limit) => Math.max(length / 2 + 6, Math.min(limit - length / 2 - 6, position));
    const x = keepInside(point.x - bounds.left, width, bounds.width);
    const y = keepInside(point.y - bounds.top, height, visibleHeight);
    const lag = Math.min(28, distance * 0.32);
    const offsetX = keepInside(x - dx * lag / distance, width, bounds.width) - x;
    const offsetY = keepInside(y - dy * lag / distance, height, visibleHeight) - y;

    image.style.cssText = `left:${x}px;top:${y}px;height:${height}px`;
    if (layer.childElementCount === 6) layer.firstElementChild.remove();
    layer.append(image);
    const centered = 'translate(-50%, -50%)';
    const animation = image.animate([
      { transform: `${centered} translate(${offsetX}px, ${offsetY}px) scale(.88)`, opacity: 1, easing: 'ease-out' },
      { transform: centered, opacity: 1, offset: 0.44 },
      { transform: centered, opacity: 1, offset: 0.52, easing: 'ease-in' },
      { transform: `${centered} scale(.3)`, opacity: 0 },
    ], { duration: 820 });
    animation.finished.then(() => image.remove(), () => image.remove());
  }

  async function showPhoto(point, dx, dy, distance) {
    if (photoSources.length > 1 && lastPhoto >= 0) {
      const next = Math.floor(Math.random() * (photoSources.length - 1));
      lastPhoto = next >= lastPhoto ? next + 1 : next;
    } else {
      lastPhoto = Math.floor(Math.random() * photoSources.length);
    }
    const image = new Image();
    image.alt = '';
    image.draggable = false;
    image.dataset.photo = '';
    image.src = photoSources[lastPhoto];
    const current = gesture;
    loading++;
    try {
      await image.decode();
      if (current === gesture && photoMode.matches && !reducedMotion.matches) showTrail(image, point, dx, dy, distance);
    } catch {
      // A missing thumbnail should not interrupt the trail.
    } finally {
      loading--;
    }
  }

  function trackPointer(event, pointer) {
    const point = { x: pointer.clientX, y: pointer.clientY };
    const bounds = art.getBoundingClientRect();
    if (point.x >= bounds.left && point.x <= bounds.right && point.y >= bounds.top && point.y <= bounds.bottom) {
      clearTrail();
      return;
    }
    if (reducedMotion.matches || event.target.closest('button, a, [data-avatar]')) {
      resetPointer();
      return;
    }
    if (!previous) {
      previous = point;
      return;
    }
    const dx = point.x - previous.x;
    const dy = point.y - previous.y;
    const distance = Math.hypot(dx, dy);
    const photos = photoMode.matches && photoSources.length > 0;
    if (distance < 76 || (photos ? loading >= 2 : !star.complete || !star.naturalWidth)) return;
    previous = point;
    if (photos) void showPhoto(point, dx, dy, distance);
    else showTrail(star.cloneNode(), point, dx, dy, distance);
  }

  surface.addEventListener('pointermove', event => {
    if (event.pointerType !== 'touch') trackPointer(event, event);
  });
  const trackTouch = event => {
    if (event.touches.length === 1) trackPointer(event, event.touches[0]);
    else resetPointer();
  };
  surface.addEventListener('touchstart', trackTouch, { passive: true });
  surface.addEventListener('touchmove', trackTouch, { passive: true });
  surface.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'touch') resetPointer();
  });
  surface.addEventListener('touchend', resetPointer);
  surface.addEventListener('touchcancel', resetPointer);
  art.addEventListener('pointerenter', clearTrail);
  photoMode.addEventListener('change', clearTrail);
  reducedMotion.addEventListener('change', clearTrail);
}
