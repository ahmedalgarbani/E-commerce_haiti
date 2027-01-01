import type { BasketItem, Course, CustomDish, MenuItem } from '@/lib/api/types';

export interface TrayProduct {
  kind: 'product';
  key: string;
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  course: Course;
  serves: number;
  choiceIds: string[];
  choiceNames: string[];
  /** What the menu said when it was added. The server prices the real order. */
  unitPrice: number;
  quantity: number;
  note: string;
}

export interface TrayCustom extends CustomDish {
  kind: 'custom';
  key: string;
  title: string;
  quantity: number;
}

export type TrayLine = TrayProduct | TrayCustom;

/** Choices a customer starts with: the marked default, or the first one that is available. */
export function defaultChoices(item: MenuItem): string[] {
  return item.optionGroups.flatMap((group) => {
    const available = group.choices.filter((choice) => choice.isAvailable);
    const marked = available.filter((choice) => choice.isDefault);
    if (marked.length > 0) return (group.type === 'single' ? marked.slice(0, 1) : marked).map((choice) => choice.id);
    return group.isRequired && available[0] ? [available[0].id] : [];
  });
}

/** Price of one piece with its options, before and after the item's offer. */
export function priceOf(item: MenuItem, choiceIds: string[]): { full: number; final: number } {
  const chosen = new Set(choiceIds);
  const extras = item.optionGroups.flatMap((group) => group.choices).filter((choice) => chosen.has(choice.id));
  const full = item.price + extras.reduce((sum, choice) => sum + choice.priceDelta, 0);
  if (!item.offer) return { full, final: full };
  const discount = item.offer.kind === 'percent' ? (full * item.offer.value) / 100 : Math.min(item.price - item.finalPrice, full);
  return { full, final: Math.round((full - discount) * 100) / 100 };
}

export function toLine(item: MenuItem, course: Course, choiceIds: string[], quantity: number, note = ''): TrayProduct {
  const chosen = new Set(choiceIds);
  const choices = item.optionGroups.flatMap((group) => group.choices).filter((choice) => chosen.has(choice.id));
  const cleanNote = note.trim();
  return {
    kind: 'product',
    key: [item.id, ...choices.map((choice) => choice.id).toSorted(), cleanNote].join('|'),
    productId: item.id,
    slug: item.slug,
    name: item.name,
    image: item.images[0] ?? null,
    course,
    serves: item.serves,
    choiceIds: choices.map((choice) => choice.id),
    choiceNames: choices.map((choice) => choice.name),
    unitPrice: priceOf(item, choiceIds).final,
    quantity,
    note: cleanNote,
  };
}

const MAX_QUANTITY = 99;

/** The same dish with the same choices is one line with a bigger quantity. */
export function addLine(lines: TrayLine[], line: TrayLine): TrayLine[] {
  const index = lines.findIndex((existing) => existing.key === line.key);
  if (index === -1) return [...lines, line];
  return lines.map((existing, i) =>
    i === index ? { ...line, quantity: Math.min(MAX_QUANTITY, existing.quantity + line.quantity) } : existing,
  );
}

export function setQuantity(lines: TrayLine[], key: string, quantity: number): TrayLine[] {
  if (quantity <= 0) return lines.filter((line) => line.key !== key);
  return lines.map((line) => (line.key === key ? { ...line, quantity: Math.min(MAX_QUANTITY, quantity) } : line));
}

export const pieces = (lines: TrayLine[]) => lines.reduce((sum, line) => sum + line.quantity, 0);

export const estimate = (lines: TrayLine[]) =>
  lines.reduce((sum, line) => sum + (line.kind === 'product' ? line.unitPrice * line.quantity : 0), 0);

/** How many people the main dishes feed. */
export const peopleFed = (lines: TrayLine[]) =>
  lines.reduce((sum, line) => {
    if (line.kind === 'custom') return sum + line.servings * line.quantity;
    return line.course === 'main' ? sum + line.serves * line.quantity : sum;
  }, 0);

export function toBasketItems(lines: TrayLine[]): BasketItem[] {
  return lines.map((line) => {
    if (line.kind === 'product') {
      const { productId, quantity, choiceIds, note } = line;
      return { kind: 'product', productId, quantity, choiceIds, note };
    }
    const { title, quantity, ingredients, details, servings, budget, image } = line;
    return { kind: 'custom', title, quantity, ingredients, details, servings, budget, image };
  });
}

export const MAX_PLATES = 9;

/** Where each plate sits on the round tray, in percent of its width. */
export function platePositions(count: number): { x: number; y: number; size: number }[] {
  const shown = Math.min(count, MAX_PLATES);
  if (shown === 0) return [];
  if (shown === 1) return [{ x: 50, y: 50, size: 60 }];
  const hasCenter = shown >= 6;
  const ring = hasCenter ? shown - 1 : shown;
  const size = [0, 0, 41, 38, 35, 31, 28, 27, 25, 23][shown]!;
  const radius = 43 - size / 2;
  const turn = shown === 2 ? 0 : -90;
  const plates = Array.from({ length: ring }, (_, i) => {
    const angle = ((turn + (360 / ring) * i) * Math.PI) / 180;
    return { x: 50 + radius * Math.cos(angle), y: 50 + radius * Math.sin(angle), size };
  });
  return hasCenter ? [{ x: 50, y: 50, size: size + 3 }, ...plates] : plates;
}
