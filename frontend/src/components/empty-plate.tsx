import { cx } from '@/lib/cx';

/** Dots all around a ring, drawn as one dashed line with no length and round ends. */
function Dots({ radius, size, colour, count = 24 }: { radius: number; size: number; colour: string; count?: number }) {
  return <circle cx="100" cy="100" r={radius} fill="none" stroke={colour} strokeWidth={size} strokeLinecap="round" strokeDasharray={`0 ${(2 * Math.PI * radius) / count}`} />;
}

/** Stands in for a dish without a photo: a painted plate in the colour of its floor, waiting to be filled. */
export function EmptyPlate({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" className={cx('drop-shadow-[0_9px_9px_rgb(20_10_12/0.28)]', className)}>
      <circle cx="100" cy="100" r="98" fill="var(--tone)" />
      <circle cx="100" cy="100" r="92" fill="var(--gypsum)" />
      <Dots radius={79} size={13} colour="var(--tone)" />
      <Dots radius={79} size={5} colour="var(--gypsum)" />
      <Dots radius={66} size={4.5} colour="var(--accent)" />
      <circle cx="100" cy="100" r="57" fill="var(--gypsum-shade)" />
      <circle cx="100" cy="102.5" r="55" fill="var(--gypsum)" />
    </svg>
  );
}
