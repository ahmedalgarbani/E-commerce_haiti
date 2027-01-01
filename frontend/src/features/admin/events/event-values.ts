import type { RestaurantEvent } from '@/lib/api/types';
import type { AdminEvent } from '../types';

export type EventValues = Pick<
  AdminEvent,
  'title' | 'summary' | 'description' | 'image' | 'endsAt' | 'location' | 'capacity' | 'pricePerGuest' | 'bookingEnabled' | 'isPublished'
> & { startsAt: string | null };

export const blankEvent: EventValues = {
  title: '', summary: '', description: '', image: null, startsAt: null, endsAt: null, location: '',
  capacity: null, pricePerGuest: null, bookingEnabled: true, isPublished: true,
};

export const valuesOf = (event: AdminEvent): EventValues => ({
  title: event.title,
  summary: event.summary,
  description: event.description,
  image: event.image,
  startsAt: event.startsAt,
  endsAt: event.endsAt,
  location: event.location,
  capacity: event.capacity,
  pricePerGuest: event.pricePerGuest || null,
  bookingEnabled: event.bookingEnabled,
  isPublished: event.isPublished,
});

/** The same evening again, on a day still to be chosen. */
export const likeEvent = (event: AdminEvent): EventValues => ({ ...valuesOf(event), startsAt: null, endsAt: null });

/** The card customers will see, before the event is saved. */
export const previewOf = (values: EventValues, seatsTaken: number, now: string): RestaurantEvent => ({
  id: 'preview',
  slug: 'preview',
  title: values.title || 'اسم الفعالية',
  summary: values.summary,
  image: values.image,
  startsAt: values.startsAt ?? now,
  endsAt: values.endsAt,
  location: values.location,
  pricePerGuest: values.pricePerGuest,
  capacity: values.capacity,
  seatsLeft: values.capacity === null ? null : Math.max(0, values.capacity - seatsTaken),
  bookingEnabled: values.bookingEnabled,
  hasEnded: false,
});

/** An event is over once it ends, or once it starts when nobody wrote down its end. */
export const isOver = ({ startsAt, endsAt }: Pick<AdminEvent, 'startsAt' | 'endsAt'>, now: number) => Date.parse(endsAt ?? startsAt) <= now;
