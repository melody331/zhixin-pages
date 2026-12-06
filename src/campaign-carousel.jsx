import { createRoot } from 'react-dom/client';
import FlexCarousel from './FlexCarousel';

const mount = document.querySelector('#campaign-flex');
const carousel = mount.parentElement;
const items = campaignWorks.map(({ cover, title }) => ({ src: cover, alt: title, title }));

function mountCarousel() {
  const root = createRoot(mount);
  const fallback = () => {
    carousel.removeAttribute('data-enhanced');
    root.unmount();
  };
  mount.addEventListener('webglcontextlost', fallback, { capture: true, once: true });
  root.render(
    <FlexCarousel
      items={items}
      preset="liquid"
      fit="natural"
      intro={matchMedia('(prefers-reduced-motion: reduce)').matches ? 'none' : 'rise'}
      cardHeight={0.63}
      gap={12}
      radius={15}
      bend={0.24}
      squeeze={0.12}
      focusOnClick={false}
      captureWheel={false}
      onReady={() => carousel.setAttribute('data-enhanced', '')}
      onSelect={index => openWork(campaignWorks, index)}
    />
  );
}

const observer = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  mountCarousel();
}, { rootMargin: '640px 0px' });
observer.observe(carousel);
