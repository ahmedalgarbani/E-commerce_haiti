import type { ReactNode } from 'react';
import { ArchWindow } from './arch-window';

interface Props {
  title: string;
  text: string;
  children?: ReactNode;
}

/** For pages with nothing behind them: a window with its shutters drawn. */
export function ClosedWindow({ title, text, children }: Props) {
  return (
    <div className="shell grid justify-items-center gap-6 pt-12 pb-8 text-center">
      <div className="shutters-closed w-52">
        <ArchWindow tone="secondary" pattern="bloom" picture={null} sizes="" className="aspect-[10/15]" />
      </div>
      <div>
        <h1 className="text-4xl md:text-5xl">{title}</h1>
        <p className="mx-auto mt-3 max-w-md text-lg text-ink-2">{text}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">{children}</div>
    </div>
  );
}
