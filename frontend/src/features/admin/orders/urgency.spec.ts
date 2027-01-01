import { describe, expect, it } from 'vitest';
import { inTurn, urgencyOf } from './urgency';

const now = Date.parse('2027-01-10T12:00:00Z');
const placed = (minutesAgo: number, dueInMinutes?: number) => ({
  createdAt: new Date(now - minutesAgo * 60_000).toISOString(),
  scheduledFor: dueInMinutes === undefined ? null : new Date(now + dueInMinutes * 60_000).toISOString(),
});

describe('urgency of a ticket', () => {
  it('grows with the wait', () => {
    expect([5, 20, 50].map((minutes) => urgencyOf(placed(minutes), now))).toEqual(['calm', 'soon', 'late']);
  });

  it('follows the appointment when there is one', () => {
    expect(urgencyOf(placed(600, 300), now)).toBe('calm');
    expect(urgencyOf(placed(600, 30), now)).toBe('soon');
    expect(urgencyOf(placed(600, -5), now)).toBe('late');
  });

  it('serves in order of arrival and leaves far appointments for last', () => {
    const [old, fresh, tomorrow] = [placed(50), placed(5), placed(300, 1440)];
    expect([tomorrow, fresh, old].toSorted(inTurn(now))).toEqual([old, fresh, tomorrow]);
  });
});
