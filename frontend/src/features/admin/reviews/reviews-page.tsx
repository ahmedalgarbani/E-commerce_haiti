'use client';

import { ArrowBendDownLeft, DotsThreeVertical, Eye, EyeSlash, Hourglass, PencilSimple, SealCheck, Trash } from '@phosphor-icons/react/ssr';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { TextArea } from '@/components/ui/field';
import { Stars } from '@/features/reviews/stars';
import { api } from '@/lib/api/browser';
import { ago } from '@/lib/format';
import { useRead, useSend } from '../data';
import { usePulse } from '../shell/use-pulse';
import type { AdminReview, Page } from '../types';
import { Badge } from '../ui/badge';
import { askFirst } from '../ui/confirm';
import { Loaded, Nothing } from '../ui/loaded';
import { PageTitle } from '../ui/page-title';
import { PopupMenu } from '../ui/popup-menu';
import { Segments } from '../ui/segments';
import { Pager } from '../ui/table';
import { useFilters } from '../ui/use-filters';
import { useForm } from '../ui/use-form';
import { useNow } from '../ui/use-now';

const NOTHING: Record<string, string> = {
  pending: 'لا تقييم ينتظر، قرأتها كلها',
  hidden: 'لا تقييمات مخفية',
};

export function ReviewsPage() {
  const { values, page, change, goTo } = useFilters('status');
  const waiting = usePulse().data?.reviews ?? 0;
  const reviews = useRead<Page<AdminReview>>('/reviews', { status: values.status, page, pageSize: 20 });

  return (
    <>
      <PageTitle title="التقييمات">
        <Segments
          label="أي التقييمات"
          value={values.status}
          onChange={(status) => change({ status })}
          options={[{ value: '', label: 'الكل' }, { value: 'pending', label: 'تنتظر النشر', count: waiting }, { value: 'published', label: 'منشورة' }, { value: 'hidden', label: 'مخفية' }]}
        />
      </PageTitle>
      <Loaded query={reviews} skeleton={<CardsSkeleton />}>
        {(found) =>
          found.rows.length === 0 ? (
            <div className="panel"><Nothing title={NOTHING[values.status] ?? 'لا تقييمات بعد'}>{!values.status && <p>حين يكتب زبون رأيه في طبق يظهر هنا، فتنشره أو ترد عليه.</p>}</Nothing></div>
          ) : (
            <div className="panel overflow-hidden">
              <ul className="divide-y divide-line">
                {found.rows.map((review) => <li key={review.id}><ReviewRow review={review} /></li>)}
              </ul>
              <Pager page={found} onGo={goTo} />
            </div>
          )
        }
      </Loaded>
    </>
  );
}

function ReviewRow({ review }: { review: AdminReview }) {
  const now = useNow();
  const [isReplying, setIsReplying] = useState(false);
  const setStatus = useSend((status: 'published' | 'hidden') => api(`/admin/reviews/${review.id}`, { method: 'PATCH', body: { status } }), {
    done: (_, status) => (status === 'published' ? 'نُشر التقييم' : 'أُخفي التقييم'),
  });
  const remove = useSend(() => api(`/admin/reviews/${review.id}`, { method: 'DELETE' }), { done: 'حُذف التقييم' });
  const removeIfSure = async () => {
    const isSure = await askFirst({ title: `حذف تقييم ${review.author}؟`, text: 'لن يعود، ويستطيع صاحبه كتابة غيره. الإخفاء يكفي إن أردت إبعاده عن الموقع.', action: 'احذفه' });
    if (isSure) remove.mutate();
  };
  const isPublished = review.status === 'published';

  return (
    <article className="grid grid-cols-1 gap-x-8 gap-y-4 p-5 md:p-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <div>
        <Stars value={review.rating} size={20} />
        <h2 className="mt-1.5 text-xl">{review.productName}</h2>
        <p className="mt-1 font-medium">{review.author}</p>
        <p className="text-sm text-ink-2">{ago(review.createdAt, now)}</p>
        {(review.contact ?? review.email) && <p className="truncate text-sm text-ink-2"><bdi dir="ltr">{review.contact ? `+${review.contact}` : review.email}</bdi></p>}
      </div>
      <div className="flex min-w-0 flex-col">
        <div className="flex items-start gap-3">
          <p className="max-w-[62ch] flex-1 text-lg leading-relaxed whitespace-pre-line">{review.comment || <span className="text-ink-3">نجوم بلا كلام</span>}</p>
          <PopupMenu label={`خيارات تقييم ${review.author}`} trigger={<DotsThreeVertical size={22} weight="bold" />} triggerClassName="-mt-1.5 ms-auto">
            <button type="button" onClick={() => setIsReplying(true)} className="popup-item"><PencilSimple size={20} />{review.reply ? 'عدّل الرد' : 'ردّ عليه'}</button>
            {isPublished && <button type="button" onClick={() => setStatus.mutate('hidden')} className="popup-item"><EyeSlash size={20} />أخفِه من الموقع</button>}
            <button type="button" onClick={() => void removeIfSure()} className="popup-item text-bad"><Trash size={20} />احذف التقييم</button>
          </PopupMenu>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 empty:hidden">
          {review.status === 'pending' && <Badge mood="warn" icon={Hourglass}>ينتظر النشر</Badge>}
          {review.status === 'hidden' && <Badge mood="quiet" icon={EyeSlash}>مخفي</Badge>}
          {review.isVerified && <Badge mood="good" icon={SealCheck}>طلبه فعلًا</Badge>}
        </div>
        {review.reply && !isReplying && (
          <div className="mt-4 max-w-[62ch] rounded-2xl bg-sunken px-4 py-3">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-ink-2"><ArrowBendDownLeft size={16} weight="bold" />ردّكم</p>
            <p className="mt-1 whitespace-pre-line">{review.reply}</p>
          </div>
        )}
        {isReplying && <ReplyForm review={review} onClose={() => setIsReplying(false)} />}
        {!isReplying && (
          <div className="mt-4 flex items-center gap-2 empty:hidden">
            {!isPublished && <Button size="sm" disabled={setStatus.isPending} onClick={() => setStatus.mutate('published')}><Eye size={19} />انشره</Button>}
            {review.status === 'pending' && <Button size="sm" look="outline" disabled={setStatus.isPending} onClick={() => setStatus.mutate('hidden')}>أخفِه</Button>}
            {!review.reply && <Button size="sm" look={isPublished ? 'soft' : 'ghost'} onClick={() => setIsReplying(true)}>ردّ عليه</Button>}
          </div>
        )}
      </div>
    </article>
  );
}

function ReplyForm({ review, onClose }: { review: AdminReview; onClose: () => void }) {
  const form = useForm({
    initial: { reply: review.reply },
    save: (values) => api(`/admin/reviews/${review.id}`, { method: 'PATCH', body: values }),
    done: 'حُفظ الرد',
    onSaved: onClose,
  });
  // The form appears because somebody asked to write, so the cursor goes straight to it.
  useEffect(() => form.ref.current?.querySelector('textarea')?.focus(), [form.ref]);
  return (
    <form ref={form.ref} onSubmit={form.submit} className="mt-4 max-w-[62ch]">
      <TextArea label="ردّكم" hint={review.status === 'published' ? 'يظهر تحت التقييم باسم المطعم' : 'يظهر تحت التقييم حين تنشره'} rows={3} maxLength={600} {...form.text('reply')} />
      <div className="mt-3 flex gap-2">
        <Button type="submit" size="sm" disabled={!form.isDirty || form.isSaving}>احفظ الرد</Button>
        <Button size="sm" look="ghost" onClick={onClose}>اتركه</Button>
      </div>
    </form>
  );
}

function CardsSkeleton() {
  return (
    <div aria-busy="true" className="panel grid gap-8 p-6">
      <span className="sr-only">نحمّل التقييمات</span>
      {[70, 52, 61].map((width) => (
        <div key={width} className="grid gap-3">
          <span className="skeleton h-5 w-28" />
          <span className="skeleton h-4" style={{ width: `${width}%` }} />
          <span className="skeleton h-9 w-40" />
        </div>
      ))}
    </div>
  );
}
