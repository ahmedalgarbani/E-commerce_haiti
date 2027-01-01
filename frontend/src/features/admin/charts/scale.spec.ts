import { describe, expect, it } from 'vitest';
import { axisFor, changeSince, compact, inWeeks, labelledPlaces, shares } from './scale';

const day = (date: string, revenue: number) => ({ day: date, registered: 2, completed: 1, lost: 1, revenue });

describe('axis', () => {
  it('ends on a round mark at or above the largest value', () => {
    expect(axisFor(57)).toEqual([0, 20, 40, 60]);
    expect(axisFor(160_000)).toEqual([0, 50_000, 100_000, 150_000, 200_000]);
    expect(axisFor(100)).toEqual([0, 25, 50, 75, 100]);
  });

  it('never splits an order in half', () => {
    expect(axisFor(3)).toEqual([0, 1, 2, 3]);
    expect(axisFor(0)).toEqual([0, 1]);
  });

  it('writes one style of figure on the whole axis', () => {
    expect([0, 2500, 5000].map((mark) => compact(mark, 5000))).toEqual(['0', '2,500', '5,000']);
    expect([0, 50_000, 100_000].map((mark) => compact(mark, 100_000))).toEqual(['0', '50 ألف', '100 ألف']);
    expect(compact(1_250_000)).toBe('1.3 مليون');
  });

  it('labels the newest column and a few before it', () => {
    expect([...labelledPlaces(30, 6)]).toEqual([4, 9, 14, 19, 24, 29]);
    expect(labelledPlaces(7, 7).size).toBe(7);
  });
});

describe('figures', () => {
  it('compares only when there is something to compare with', () => {
    expect(changeSince(120, 100)).toBe(20);
    expect(changeSince(50, 100)).toBe(-50);
    expect(changeSince(50, 0)).toBeNull();
  });

  it('gathers days into weeks that end today', () => {
    const weeks = inWeeks([day('2026-01-01', 5), ...Array.from({ length: 7 }, (_, i) => day(`2026-01-0${i + 2}`, 10))]);
    expect(weeks).toHaveLength(2);
    expect(weeks[0]).toMatchObject({ from: '2026-01-01', to: '2026-01-01', revenue: 5 });
    expect(weeks[1]).toMatchObject({ from: '2026-01-02', to: '2026-01-08', revenue: 70, registered: 14 });
  });

  it('splits a whole into percentages that add up to 100', () => {
    expect(shares([1, 1, 1])).toEqual([34, 33, 33]);
    expect(shares([5, 0, 5])).toEqual([50, 0, 50]);
    expect(shares([0, 0])).toEqual([0, 0]);
  });
});
