'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Fragment } from 'react';
import { toneAt } from '@/lib/tones';
import { cx } from '@/lib/cx';
import { floorsFor, isOpenAt } from '../nav';
import { useSession } from '../session';
import { usePulse } from './use-pulse';

/** Every page the person may open. A window lights up where someone is waiting. */
export function Floors({ onGo }: { onGo?: () => void }) {
  const pathname = usePathname();
  const { me } = useSession();
  const { data: pulse } = usePulse();

  return (
    <nav aria-label="أقسام اللوحة">
      {floorsFor(me.permissions).map((floor, level) => (
        <Fragment key={floor[0]!.href}>
          {level > 0 && <div className="floor-band" />}
          <ul>
            {floor.map(({ href, label, icon: Icon, waiting }) => {
              const isHere = isOpenAt(href, pathname);
              const count = waiting && pulse ? pulse[waiting] : 0;
              return (
                <li key={href}>
                  <Link href={href} onClick={onGo} aria-current={isHere ? 'page' : undefined} data-tone={toneAt(level)} className={cx('floor-link', (isHere || count > 0) && 'is-lit')}>
                    <span className="niche"><Icon size={18} weight={isHere ? 'fill' : 'regular'} /></span>
                    {label}
                    {count > 0 && (
                      <span className="ms-auto min-w-6 rounded-full bg-on-street px-1.5 text-center text-xs leading-6 font-semibold text-street tabular-nums">
                        {count > 99 ? '+99' : count}
                        <span className="sr-only"> في الانتظار</span>
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </Fragment>
      ))}
    </nav>
  );
}
