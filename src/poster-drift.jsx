import { createRoot } from 'react-dom/client';
import { useLayoutEffect, useRef, useState } from 'react';
import DriftWall from './DriftWall';

const mount = document.querySelector('#poster-drift');
const gallery = document.querySelector('#poster-gallery');
const toggle = document.querySelector('.poster-view-toggle');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const items = posterCards.map((card, index) => {
  const image = card.querySelector('img');
  return { image: image.getAttribute('src'), title: posterWorks[index].title, width: Number(image.getAttribute('width')),
    height: Number(image.getAttribute('height')), index };
});

function PosterDrift() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  const columns = width < 480 ? 3 : width < 780 ? 4 : 5;
  const gap = width < 480 ? 9 : 16;
  return (
    <div ref={ref} className="poster-drift-surface">
      {width > 0 && <DriftWall
        items={items}
        columns={columns}
        tileWidth={Math.floor(width / columns - gap)}
        gap={gap}
        tilt={width < 480 ? 11 : 16}
        turn={width < 480 ? -9 : -14}
        speed={34}
        lift={42}
        fade={0.37}
        dim={0.9}
        overlayColor="#1e3953"
        onSelect={index => { if (!workDialog.open) openWork(posterWorks, index); }}
        modal={workDialog}
      />}
    </div>
  );
}

let root;
let staticGallery = false;
function updateGallery() {
  const animated = !reduced.matches && !staticGallery;
  toggle.hidden = reduced.matches;
  toggle.textContent = animated ? '查看全部作品' : '返回动态展示';
  mount.hidden = !animated;
  gallery.hidden = animated;
  if (animated && !root) {
    root = createRoot(mount);
    root.render(<PosterDrift />);
  } else if (!animated && root) {
    root.unmount();
    root = undefined;
  }
}

const observer = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  updateGallery();
  reduced.addEventListener('change', updateGallery);
  toggle.addEventListener('click', () => {
    staticGallery = !staticGallery;
    updateGallery();
  });
}, { rootMargin: '400px 0px' });
observer.observe(document.querySelector('#posters'));
