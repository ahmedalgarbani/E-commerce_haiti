/** Sends a copy of the dish along an arc to the tray button that is on screen. */
export function flyToTray(from: Element | null, picture: string | null): void {
  const target = [...document.querySelectorAll('[data-tray-target]')].find((element) => element.getBoundingClientRect().width > 0);
  if (!from || !target || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const start = from.getBoundingClientRect();
  const end = target.getBoundingClientRect();
  const size = Math.min(start.width, 190);
  const dx = end.left + end.width / 2 - (start.left + start.width / 2);
  const dy = end.top + end.height / 2 - (start.top + start.height / 2);

  const carrier = document.createElement('div');
  Object.assign(carrier.style, {
    position: 'fixed',
    zIndex: '60',
    pointerEvents: 'none',
    left: `${start.left + start.width / 2 - size / 2}px`,
    top: `${start.top + start.height / 2 - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
  });
  const plate = document.createElement(picture ? 'img' : 'span');
  Object.assign(plate.style, { display: 'block', width: '100%', height: '100%', objectFit: 'contain', borderRadius: '50%' });
  if (plate instanceof HTMLImageElement) plate.src = picture!;
  else plate.style.background = 'var(--accent)';
  carrier.append(plate);
  (from.closest('dialog') ?? document.body).append(carrier);

  // Sideways at a steady pace, and up before down: together they draw the arc.
  const duration = 720;
  carrier.animate({ transform: ['translateX(0)', `translateX(${dx}px)`] }, { duration, easing: 'cubic-bezier(.4,.1,.7,1)', fill: 'forwards' });
  const lift = Math.min(-60, dy * 0.15 - 70);
  plate
    .animate(
      [
        { transform: 'translateY(0) scale(1)', easing: 'cubic-bezier(.2,.7,.5,1)' },
        { transform: `translateY(${lift}px) scale(.72) rotate(-30deg)`, offset: 0.34, easing: 'cubic-bezier(.5,0,.8,.6)' },
        { transform: `translateY(${dy}px) scale(.12) rotate(-140deg)`, opacity: 0.85 },
      ],
      { duration, fill: 'forwards' },
    )
    .finished.finally(() => carrier.remove());
}
