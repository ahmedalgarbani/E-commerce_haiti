'use client';

import { useRouter } from 'next/navigation';
import { TextArea, TextField } from '@/components/ui/field';
import { EventCard } from '@/features/events/event-card';
import { api } from '@/lib/api/browser';
import { useSession } from '../session';
import type { AdminEvent } from '../types';
import { FormSection } from '../ui/form-section';
import { MomentField } from '../ui/moment-field';
import { NumberField } from '../ui/number-field';
import { PicturesField } from '../ui/pictures-field';
import { SaveBar } from '../ui/save-bar';
import { SwitchRow } from '../ui/switch';
import { useForm } from '../ui/use-form';
import { previewOf, type EventValues } from './event-values';

interface Props {
  /** Null while a new event is being written. */
  event: AdminEvent | null;
  initial: EventValues;
  /** When the screen was opened. Stands in for the date until one is chosen. */
  now: string;
}

export function EventForm({ event, initial, now }: Props) {
  const router = useRouter();
  const { general } = useSession();
  const form = useForm<EventValues, AdminEvent>({
    initial,
    save: (values) => api(event ? `/admin/events/${event.id}` : '/admin/events', { method: event ? 'PUT' : 'POST', body: { ...values, startsAt: values.startsAt ?? undefined } }),
    done: event ? 'حُفظت الفعالية' : 'أُضيفت الفعالية',
    onSaved: ({ id }) => !event && router.replace(`/admin/events/${id}`),
  });
  const { values, errors, set, text } = form;

  return (
    <form ref={form.ref} onSubmit={form.submit}>
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_23rem] xl:gap-8">
        <div className="grid grid-cols-1 gap-5">
          <FormSection title="الفعالية">
            <TextField label="اسمها" maxLength={90} placeholder="مثل: ليلة العود" {...text('title')} wrapperClassName="sm:col-span-2" />
            <TextField label="وصف قصير" isOptional hint="سطر واحد تحت الاسم" maxLength={180} {...text('summary')} wrapperClassName="sm:col-span-2" />
            <TextArea label="التفاصيل" isOptional hint="ماذا سيحدث، ولمن تناسب، وماذا يشمل السعر" rows={5} maxLength={3000} {...text('description')} wrapperClassName="sm:col-span-2" />
            <div className="sm:col-span-2">
              <PicturesField label="صورة" value={values.image ? [values.image] : []} onChange={([image = null]) => set({ image })} error={errors.image} hint="تظهر في صفحة الفعالية وحين يُرسل رابطها" />
            </div>
          </FormSection>

          <FormSection title="متى وأين">
            <MomentField label="تبدأ" usualTime="20:00" value={values.startsAt} onChange={(startsAt) => set({ startsAt })} error={errors.startsAt} />
            <MomentField label="تنتهي" usualTime="23:00" isOptional value={values.endsAt} onChange={(endsAt) => set({ endsAt })} error={errors.endsAt} />
            <TextField label="المكان" isOptional maxLength={120} placeholder="مثل: المنظر العلوي" {...text('location')} wrapperClassName="sm:col-span-2" />
          </FormSection>

          <FormSection title="الحجز">
            <SwitchRow label="تقبل الحجز من الموقع" hint="أطفئه إن كان الحضور مفتوحًا بلا حجز" isOn={values.bookingEnabled} onChange={(bookingEnabled) => set({ bookingEnabled })} className="sm:col-span-2" />
            {values.bookingEnabled && <NumberField label="عدد المقاعد" isOptional isWhole unit="مقعد" value={values.capacity} onChange={(capacity) => set({ capacity })} error={errors.capacity} hint="يتوقف الحجز حين تكتمل. اتركه فارغًا إن كان المكان يتسع." />}
            <NumberField label="السعر للشخص" isOptional unit={general.currency.symbol} value={values.pricePerGuest} onChange={(pricePerGuest) => set({ pricePerGuest })} error={errors.pricePerGuest} hint="اتركه فارغًا إن كان الدخول مجانًا" />
          </FormSection>

          <FormSection title="الظهور">
            <SwitchRow label="ظاهرة في الموقع" hint="تختفي وحدها من القادمة حين تنتهي" isOn={values.isPublished} onChange={(isPublished) => set({ isPublished })} className="sm:col-span-2" />
          </FormSection>
        </div>
        <Preview values={values} seatsTaken={event?.seatsTaken ?? 0} now={now} />
      </div>
      <SaveBar isDirty={form.isDirty} isSaving={form.isSaving} onUndo={form.undo} label={event ? undefined : 'أضف الفعالية'} />
    </form>
  );
}

function Preview({ values, seatsTaken, now }: { values: EventValues; seatsTaken: number; now: string }) {
  const { general } = useSession();
  return (
    <aside aria-label="معاينة" className="xl:sticky xl:top-8">
      <p className="mb-3 text-sm font-semibold text-ink-2">هكذا تراها في صفحة «ليالينا»</p>
      <div inert><EventCard event={previewOf(values, seatsTaken, now)} index={0} general={general} /></div>
    </aside>
  );
}
