import { Star } from '@phosphor-icons/react/ssr';

export function Stars({ value, size = 18 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex text-accent-text" role="img" aria-label={`${value.toFixed(1)} من 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} weight={value >= n - 0.25 ? 'fill' : 'regular'} />
      ))}
    </span>
  );
}
