'use client';

import { ForkKnife } from '@phosphor-icons/react/ssr';
import { Picture } from '@/components/picture';
import { cx } from '@/lib/cx';
import { isCutout } from '@/lib/image';
import { MAX_PLATES, platePositions, type TrayLine } from './tray';
import { WovenTray } from './woven-tray';

/** Stands for a dish the customer described without a photo. */
const POT = '/art/cut-pot/1200.webp';

interface Props {
  lines: Pick<TrayLine, 'key' | 'kind' | 'image' | 'quantity'>[];
  className?: string;
}

/** The order as it would look on the floor cloth: one plate for each dish, arranged on the tray. */
export function TrayPlates({ lines, className }: Props) {
  const positions = platePositions(lines.length);
  const hidden = lines.length - MAX_PLATES;
  return (
    <WovenTray className={className}>
      {lines.slice(0, MAX_PLATES).map((line, i) => {
        const { x, y, size } = positions[i]!;
        const picture = line.image ?? (line.kind === 'custom' ? POT : null);
        return (
          <div
            key={line.key}
            className="plate absolute aspect-square -translate-1/2 transition-all duration-500 ease-spring"
            style={{ left: `${x}%`, top: `${y}%`, width: `${size}%` }}
          >
            {picture ? (
              <Picture
                src={picture}
                alt=""
                sizes="12rem"
                className={cx('size-full', isCutout(picture) ? 'scale-112 object-contain' : 'rounded-full object-cover shadow-float ring-4 ring-gypsum')}
              />
            ) : (
              <span className="grid size-full place-items-center rounded-full bg-gypsum text-primary-text shadow-float">
                <ForkKnife size="48%" weight="duotone" />
              </span>
            )}
            {line.quantity > 1 && (
              <span className="absolute end-0 bottom-0 grid size-7 place-items-center rounded-full bg-ink font-display text-sm font-semibold text-wall">
                {line.quantity}
              </span>
            )}
          </div>
        );
      })}
      {hidden > 0 && (
        <span className="absolute end-2 top-2 rounded-full bg-ink px-3 py-1 font-display text-sm text-wall">+{hidden}</span>
      )}
    </WovenTray>
  );
}

