import { X } from '@phosphor-icons/react/ssr';
import { Picture } from '@/components/picture';
import { cx } from '@/lib/cx';
import { glassOf } from './ingredients';

interface Props {
  ingredients: string[];
  onRemove: (name: string) => void;
}

/** The customer's pot, seen from above. Everything they name drops in and floats. */
export function Pot({ ingredients, onRemove }: Props) {
  const isCrowded = ingredients.length > 12;
  return (
    <div className="pot relative mx-auto w-full max-w-lg" data-dish="pot">
      <Picture src="/art/cut-pot/1200.webp" alt="" sizes="(min-width: 64rem) 32rem, 92vw" isUrgent className="w-full" />
      <svg viewBox="0 0 200 130" className="steam" aria-hidden="true">
        <path d="M58 128c-14-20 12-32 0-54s10-30 2-50" />
        <path d="M100 128c-16-22 14-36 0-60s12-36 0-62" />
        <path d="M142 128c14-20-12-32 0-54s-10-30-2-50" />
      </svg>
      <ul className="absolute inset-[17%_22%_24%_22%] flex flex-wrap content-center items-center justify-center gap-1.5" aria-label="في القدر">
        {ingredients.map((name) => (
          <li key={name} data-tone={glassOf(name)} className="drops-in">
            <button
              type="button"
              onClick={() => onRemove(name)}
              aria-label={`أخرج ${name}`}
              className={cx('glass-piece group flex items-center gap-1 rounded-full bg-tone font-semibold text-on-tone', isCrowded ? 'px-2.5 py-0.5 text-xs md:text-sm' : 'px-3.5 py-1.5 text-sm md:text-base')}
            >
              {name}
              <X size={12} weight="bold" className="opacity-60 transition group-hover:opacity-100" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
