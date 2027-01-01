import { EventCard } from '@/features/events/event-card';
import type { RestaurantEvent, Settings } from '@/lib/api/types';
import { SectionHead } from './section-head';

export function ComingEvents({ events, general }: { events: RestaurantEvent[]; general: Settings['general'] }) {
  if (events.length === 0) return null;
  return (
    <section className="shell mt-24 md:mt-36" aria-labelledby="events-title">
      <SectionHead id="events-title" title="ليالينا القادمة" href="/events" link="كل الفعاليات" />
      <div className="grid gap-x-14 gap-y-12 lg:grid-cols-2">
        {events.slice(0, 2).map((event, i) => (
          <EventCard key={event.id} event={event} index={i} general={general} />
        ))}
      </div>
    </section>
  );
}
