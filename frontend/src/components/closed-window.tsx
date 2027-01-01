import type { ReactNode } from 'react';
import { ArchWindow } from './arch-window';

interface Props {
  /** `h2` under a page that already has its own title. */
  heading?: 'h1' | 'h2';
  title: string;
  text: string;
  children?: ReactNode;
}

/** For pages with nothing behind them: a window with its shutters drawn. */
export function ClosedWindow({ heading: Heading = 'h1', title, text, children }: Props) {
  return (
    <div className="shell grid justify-items-center gap-6 pt-12 pb-8 text-center">
      <div className="shutters-closed w-52">
        <ArchWindow tone="secondary" pattern="bloom" picture={null} sizes="" className="aspect-[10/15]" />
      </div>
      <div>
        <Heading className="text-4xl md:text-5xl">{title}</Heading>
        <p className="mx-auto mt-3 max-w-md text-lg text-ink-2">{text}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">{children}</div>
    </div>
  );
}
