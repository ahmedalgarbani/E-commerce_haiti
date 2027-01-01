'use client';

import { Moon, Sun } from '@phosphor-icons/react/ssr';
import type { MouseEvent } from 'react';
import { IconButton } from '@/components/ui/button';

/** Night falls from the button outward. Which icon shows is decided in CSS, so nothing flickers on load. */
export function ThemeToggle({ className }: { className?: string }) {
  const toggle = (event: MouseEvent<HTMLButtonElement>) => {
    const root = document.documentElement;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    const apply = () => {
      root.dataset.theme = next;
      const wall = getComputedStyle(root).getPropertyValue('--wall');
      for (const meta of document.querySelectorAll('meta[name=theme-color]')) meta.setAttribute('content', wall);
    };
    try {
      localStorage.setItem('theme', next);
    } catch {
      // Private windows may refuse storage; the choice then lasts for this page only.
    }
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return apply();

    const box = event.currentTarget.getBoundingClientRect();
    const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add('theme-switching');
    const transition = document.startViewTransition(apply);
    void transition.ready.then(() =>
      root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' },
      ),
    );
    void transition.finished.finally(() => root.classList.remove('theme-switching'));
  };

  return (
    <IconButton aria-label="تبديل الوضع الليلي" onClick={toggle} className={className}>
      <Moon size={23} className="dark:hidden" />
      <Sun size={23} className="hidden dark:block" />
    </IconButton>
  );
}
