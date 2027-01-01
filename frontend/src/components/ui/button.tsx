import Link from 'next/link';
import type { ComponentProps } from 'react';
import { cx } from '@/lib/cx';

type Look = 'solid' | 'soft' | 'outline' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

const LOOKS: Record<Look, string> = {
  solid: 'bg-tone text-on-tone hover:bg-tone-deep hover:text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.22),0_10px_20px_-12px_var(--tone)]',
  soft: 'bg-tone-soft text-tone-text hover:brightness-95 dark:hover:brightness-125',
  outline: 'border-[1.5px] border-line-strong text-ink hover:border-ink',
  ghost: 'text-ink hover:bg-sunken',
};

const SIZES: Record<Size, string> = {
  sm: 'min-h-10 px-4 text-sm gap-1.5 rounded-xl',
  md: 'min-h-12 px-5 gap-2 rounded-2xl',
  lg: 'min-h-14 px-7 text-lg gap-2.5 rounded-2xl',
};

interface Style {
  look?: Look;
  size?: Size;
}

const classes = ({ look = 'solid', size = 'md' }: Style, className?: string) =>
  cx(
    'inline-flex items-center justify-center font-semibold whitespace-nowrap select-none transition duration-200 active:translate-y-px disabled:opacity-55 disabled:active:translate-y-0',
    LOOKS[look],
    SIZES[size],
    className,
  );

export function Button({ look, size, className, type = 'button', ...rest }: Style & ComponentProps<'button'>) {
  return <button type={type} className={classes({ look, size }, className)} {...rest} />;
}

export function ButtonLink({ look, size, className, ...rest }: Style & ComponentProps<typeof Link>) {
  return <Link className={classes({ look, size }, className)} {...rest} />;
}

export function IconButton({ className, type = 'button', ...rest }: ComponentProps<'button'> & { 'aria-label': string }) {
  return (
    <button
      type={type}
      className={cx('grid size-11 shrink-0 place-items-center rounded-full text-ink transition hover:bg-sunken active:scale-95', className)}
      {...rest}
    />
  );
}
