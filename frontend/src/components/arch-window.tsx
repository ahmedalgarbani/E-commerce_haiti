import type { CSSProperties, ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { isCutout } from '@/lib/image';
import type { Glass } from '@/lib/theme/theme';
import { Picture } from './picture';
import type { WindowPattern } from './qamariya/pattern';
import { Qamariya } from './qamariya/qamariya';

interface Props {
  tone: Glass;
  pattern: WindowPattern;
  turn?: number;
  picture: string | null;
  sizes: string;
  /** Place in the row; each window opens a beat after the one before. */
  index?: number;
  isUrgent?: boolean;
  className?: string;
  children?: ReactNode;
}

/** A window of the house: stained glass above, painted shutters below, and the dish behind them. */
export function ArchWindow({ tone, pattern, turn, picture, sizes, index = 0, isUrgent, className, children }: Props) {
  return (
    <div className={cx('window opens', className)} data-tone={tone} style={{ '--i': index } as CSSProperties}>
      <div className="window-frame">
        <div className="window-glass lit">
          <Qamariya pattern={pattern} turn={turn} />
        </div>
        <div className="window-beam" />
        <div className="window-opening">
          {children ??
            (picture && (
              <div className="window-dish">
                <Picture
                  src={picture}
                  alt=""
                  sizes={sizes}
                  isUrgent={isUrgent}
                  className={isCutout(picture) ? undefined : 'size-full object-cover'}
                />
              </div>
            ))}
          <span className="shutter shutter-right" />
          <span className="shutter shutter-left" />
        </div>
      </div>
      <div className="window-sill" />
    </div>
  );
}
