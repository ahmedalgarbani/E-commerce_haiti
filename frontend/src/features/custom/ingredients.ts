import type { Glass } from '@/lib/theme/theme';

/** Each shelf of the pantry has its own glass colour, so the pot reads at a glance. */
export const PANTRY: { shelf: string; glass: Glass; names: string[] }[] = [
  { shelf: 'لحوم وأسماك', glass: 'primary', names: ['لحم بلدي', 'دجاج', 'سمك', 'ربيان', 'كبدة'] },
  { shelf: 'خضار وفواكه', glass: 'support', names: ['طماطم', 'بصل', 'بطاطس', 'باذنجان', 'بامية', 'ليمون', 'تمر'] },
  { shelf: 'حبوب ومكسرات', glass: 'accent', names: ['رز', 'بر بلدي', 'عدس', 'فاصوليا', 'لوز', 'فستق'] },
  { shelf: 'نكهات وألبان', glass: 'secondary', names: ['ثوم', 'بسباس', 'كزبرة', 'هيل', 'زعفران', 'سمن', 'جبن', 'عسل'] },
];

const GLASS_OF = new Map(PANTRY.flatMap(({ glass, names }) => names.map((name) => [name, glass] as const)));
const SPARE: Glass[] = ['support', 'accent', 'secondary', 'primary'];

/** Something we have no shelf for still keeps one colour for as long as it is in the pot. */
export function glassOf(name: string): Glass {
  const known = GLASS_OF.get(name);
  if (known) return known;
  const sum = [...name].reduce((total, letter) => total + letter.codePointAt(0)!, 0);
  return SPARE[sum % SPARE.length]!;
}

export const MOST_INGREDIENTS = 25;

/** People paste or type several at once: "رز، بصل وثوم" is three ingredients. */
export function splitNames(text: string): string[] {
  return text
    .split(/[،,\n+]|\s+و(?=\S{2,})/u)
    .map((name) => name.trim().slice(0, 40))
    .filter(Boolean);
}

export function addTo(pot: string[], text: string): string[] {
  return [...new Set([...pot, ...splitNames(text)])].slice(0, MOST_INGREDIENTS);
}
