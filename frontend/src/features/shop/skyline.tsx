import type { Glass } from '@/lib/theme/theme';

const WIDTH = 1600;
const HEIGHT = 230;
/** [width, height, floors, windows per floor] of each tower house, right to left. */
const HOUSES: [number, number, number, number][] = [
  [118, 150, 3, 3], [92, 196, 4, 2], [134, 128, 2, 3], [104, 214, 5, 2], [126, 168, 3, 3], [84, 120, 2, 2], [112, 184, 4, 2],
  [138, 142, 3, 3], [96, 206, 5, 2], [120, 158, 3, 3], [88, 190, 4, 2], [130, 132, 2, 3], [108, 176, 4, 2], [150, 148, 3, 3],
];
const GLASS: Glass[] = ['accent', 'primary', 'accent', 'secondary', 'support', 'accent'];

const pane = (x: number, y: number, w: number) => `M${x} ${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0v${w * 0.95}h${-w}Z`;

function drawStreet() {
  let houses = '';
  let bands = '';
  const windows = new Map<Glass, string>();
  let x = 0;
  for (const [index, [width, height, floors, perFloor]] of HOUSES.entries()) {
    const top = HEIGHT - height;
    houses += `M${x} ${HEIGHT}V${top + 8}`;
    const teeth = Math.round(width / 15);
    const tooth = width / (teeth * 2 - 1);
    for (let t = 0; t < teeth * 2 - 1; t += 1) houses += `V${t % 2 === 0 ? top : top + 8}h${tooth.toFixed(2)}`;
    houses += `V${HEIGHT}Z`;

    const floorHeight = (height - 22) / floors;
    for (let floor = 0; floor < floors; floor += 1) {
      const y = top + 18 + floor * floorHeight;
      bands += `M${x + 3} ${y}H${x + width - 3}`;
      const size = Math.min(17, floorHeight * 0.44);
      const gap = width / perFloor;
      for (let w = 0; w < perFloor; w += 1) {
        const glass = GLASS[(index * 3 + floor * 2 + w) % GLASS.length]!;
        windows.set(glass, (windows.get(glass) ?? '') + pane(Math.round(x + gap * (w + 0.5) - size / 2), Math.round(y + floorHeight * 0.2), Math.round(size)));
      }
    }
    x += width;
  }
  return { houses, bands, windows: [...windows] };
}

/** Old Sana'a along the bottom of every page. After dark its windows are the brightest thing on it. */
export function Skyline() {
  const { houses, bands, windows } = drawStreet();
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMax slice" className="block h-32 w-full md:h-52" aria-hidden="true">
      <path d={houses} className="fill-street" stroke="var(--wall)" strokeWidth="2.5" />
      <path d={`M0 ${HEIGHT}H${WIDTH}`} stroke="var(--street)" strokeWidth="5" />
      <path d={bands} stroke="var(--gypsum)" strokeWidth="2.5" strokeDasharray="5 3" opacity=".75" />
      {windows.map(([glass, d]) => (
        <path key={glass} d={d} fill={`var(--${glass})`} stroke="var(--gypsum)" strokeWidth="2" />
      ))}
    </svg>
  );
}
