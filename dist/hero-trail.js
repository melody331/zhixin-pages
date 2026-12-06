function setupHeroTrail(surface) {
  const layer = surface.querySelector('.hero-trail');
  const art = surface.querySelector('.hero-art');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const star = new Image();
  star.alt = '';
  star.decoding = 'async';
  star.draggable = false;
  star.src = 'assets/imgChecker1.svg';
  let previous;

  function resetPointer() {
    previous = undefined;
  }

  function clearTrail() {
    resetPointer();
    if (layer.firstElementChild) layer.replaceChildren();
  }

  function showStar(point, dx, dy, distance) {
    const image = star.cloneNode();
    const bounds = surface.getBoundingClientRect();
    const height = Math.min(54, bounds.width * 0.1, bounds.height * 0.72);
    const width = height * star.naturalWidth / star.naturalHeight;
    const keepInside = (position, length, limit) => Math.max(length / 2 + 6, Math.min(limit - length / 2 - 6, position));
    const x = keepInside(point.x - bounds.left, width, bounds.width);
    const y = keepInside(point.y - bounds.top, height, bounds.height);
    const lag = Math.min(28, distance * 0.32);
    const offsetX = keepInside(x - dx * lag / distance, width, bounds.width) - x;
    const offsetY = keepInside(y - dy * lag / distance, height, bounds.height) - y;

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
    if (distance < 76 || !star.complete || !star.naturalWidth) return;
    previous = point;
    showStar(point, dx, dy, distance);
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
  reducedMotion.addEventListener('change', clearTrail);
}
