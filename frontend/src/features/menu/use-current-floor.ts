'use client';

import { useEffect, useState } from 'react';

/** Follows the visitor up and down the page and tells which section they are reading. */
export function useCurrentFloor(ids: string[]): string | undefined {
  const [current, setCurrent] = useState(ids[0]);
  const key = ids.join('|');

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const arrived = entries.find((entry) => entry.isIntersecting);
        if (arrived) setCurrent(arrived.target.id);
      },
      { rootMargin: '-34% 0px -62% 0px' },
    );
    for (const id of key.split('|')) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, [key]);

  return current && ids.includes(current) ? current : ids[0];
}
