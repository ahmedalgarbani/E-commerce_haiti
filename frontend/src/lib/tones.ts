import type { WindowPattern } from '@/components/qamariya/pattern';
import type { Glass } from './theme/theme';

const TONES: Glass[] = ['primary', 'support', 'secondary', 'accent'];
const PATTERNS: WindowPattern[] = ['dahlia', 'bloom', 'peacock', 'sunburst'];

/** Neighbours in a row always differ in colour and in pattern. */
export const toneAt = (index: number): Glass => TONES[index % TONES.length]!;
export const patternAt = (index: number): WindowPattern => PATTERNS[index % PATTERNS.length]!;
