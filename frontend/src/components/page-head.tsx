import type { ReactNode } from 'react';

interface Props {
  title: string;
  children?: ReactNode;
}

/** The opening words of an inner page. */
export function PageHead({ title, children }: Props) {
  return (
    <header className="shell pt-8 pb-8 md:pt-12 md:pb-11">
      <h1 className="text-5xl md:text-7xl">{title}</h1>
      {children && <p className="mt-4 max-w-2xl text-lg text-ink-2 md:text-xl">{children}</p>}
    </header>
  );
}
