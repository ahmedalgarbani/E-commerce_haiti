import { ArrowLeft } from '@phosphor-icons/react/ssr';
import Link from 'next/link';

interface Props {
  id: string;
  title: string;
  href?: string;
  link?: string;
}

export function SectionHead({ id, title, href, link }: Props) {
  return (
    <div className="mb-7 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 md:mb-9">
      <h2 id={id} className="text-4xl md:text-5xl">{title}</h2>
      {href && (
        <Link href={href} className="group inline-flex min-h-11 items-center gap-2 font-semibold text-tone-text">
          {link}
          <ArrowLeft size={19} weight="bold" className="transition group-hover:-translate-x-1" />
        </Link>
      )}
    </div>
  );
}
