import type { Course, Menu, MenuItem, TrackedOrder } from '@/lib/api/types';
import { toLine, type TrayLine } from '@/features/tray/tray';
import { uuid } from '@/lib/uuid';

/** Puts an old order back on the tray, using today's menu and today's prices. */
export function linesFrom(order: TrackedOrder, menu: Menu): { lines: TrayLine[]; missing: string[] } {
  const today = new Map<string, { item: MenuItem; course: Course }>(
    menu.categories.flatMap(({ course, products }) => products.map((item) => [item.id, { item, course }] as const)),
  );
  const lines: TrayLine[] = [];
  const missing: string[] = [];

  for (const old of order.items) {
    if (old.kind === 'custom' && old.custom) {
      lines.push({ kind: 'custom', key: uuid(), title: old.name, quantity: old.quantity, ...old.custom });
      continue;
    }
    const found = old.productId ? today.get(old.productId) : undefined;
    if (!found?.item.isOrderable) {
      missing.push(old.name);
      continue;
    }
    lines.push(toLine(found.item, found.course, sameChoices(found.item, old.options), old.quantity, old.note));
  }
  return { lines, missing };
}

/** Choices are matched by name; one that is gone falls back to the first available in its group. */
function sameChoices(item: MenuItem, chosen: { group: string; choice: string }[]): string[] {
  return item.optionGroups.flatMap((group) => {
    const names = new Set(chosen.filter((option) => option.group === group.name).map((option) => option.choice));
    const available = group.choices.filter((choice) => choice.isAvailable);
    const same = available.filter((choice) => names.has(choice.name));
    if (same.length > 0) return same.map((choice) => choice.id);
    return group.isRequired && available[0] ? [available[0].id] : [];
  });
}
