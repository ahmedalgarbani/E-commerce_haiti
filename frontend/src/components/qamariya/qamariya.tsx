import { buildPattern, type PatternName } from './pattern';

const TRACERY: Record<PatternName, number> = { bloom: 1.7, dahlia: 1.8, peacock: 1.8, sunburst: 1.8, mark: 2 };

interface Props {
  pattern?: PatternName;
  turn?: number;
  className?: string;
}

/** A half-moon of stained glass in the restaurant's own colours. Decoration only. */
export function Qamariya({ pattern = 'bloom', turn = 0, className }: Props) {
  const tracery = TRACERY[pattern];
  return (
    <svg viewBox="0 0 200 100" className={`qamariya ${className ?? ''}`} aria-hidden="true" focusable="false">
      <path d="M0 100A100 100 0 0 1 200 100Z" fill="var(--gypsum)" />
      {buildPattern(pattern, turn).map(({ panes, outline }, index) => (
        <g key={index}>
          <path d={outline} fill="var(--lamp)" />
          {panes.map(({ d, glass, strength }, i) => (
            <path key={i} d={d} fill={`var(--${glass})`} fillOpacity={strength} />
          ))}
          {pattern !== 'mark' && (
            <path d={outline} fill="none" stroke="#000" strokeOpacity=".3" strokeWidth={tracery} transform="translate(.5 .8)" />
          )}
          <path d={outline} fill="none" stroke="var(--gypsum)" strokeWidth={tracery} strokeLinejoin="round" />
        </g>
      ))}
    </svg>
  );
}
