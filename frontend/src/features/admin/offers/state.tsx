import { CalendarBlank, CheckCircle, Flag, HourglassMedium, PauseCircle, Prohibit } from '@phosphor-icons/react/ssr';
import type { Icon } from '@phosphor-icons/react';
import type { OfferState } from '../types';
import { Badge, type Mood } from '../ui/badge';

/** In the order staff care about them: what is running comes first. */
const STATES: Record<OfferState, { label: string; mood: Mood; icon: Icon }> = {
  running: { label: 'يعمل الآن', mood: 'good', icon: CheckCircle },
  off_day: { label: 'ليس اليوم', mood: 'info', icon: CalendarBlank },
  scheduled: { label: 'لم يبدأ', mood: 'info', icon: HourglassMedium },
  paused: { label: 'متوقف', mood: 'quiet', icon: PauseCircle },
  used_up: { label: 'انتهت مراته', mood: 'warn', icon: Prohibit },
  ended: { label: 'انتهى', mood: 'quiet', icon: Flag },
};

const ORDER = Object.keys(STATES) as OfferState[];
export const byState = (a: { state: OfferState }, b: { state: OfferState }) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state);

export function StateBadge({ state }: { state: OfferState }) {
  const { label, mood, icon } = STATES[state];
  return <Badge mood={mood} icon={icon}>{label}</Badge>;
}
