'use client';

import { CaretLeft } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { api } from '@/lib/api/browser';
import type { Settings, Zone } from '@/lib/api/types';
import { cx } from '@/lib/cx';
import { toneAt } from '@/lib/tones';
import { useRead, useSend } from '../data';
import { Loaded, RowsSkeleton } from '../ui/loaded';
import { PageTitle } from '../ui/page-title';
import { QuickSwitch } from '../ui/quick-switch';
import { SECTIONS } from './sections';

export function SettingsPage() {
  const settings = useRead<Settings>('/settings');
  const zones = useRead<Zone[]>('/zones');
  return (
    <>
      <PageTitle title="الإعدادات" note="كل ما يراه الزبون في الموقع يُضبط من هنا." />
      <Loaded query={settings} skeleton={<div className="panel"><RowsSkeleton /></div>}>
        {(all) => (
          <>
            <DoorSign ordering={all.ordering} />
            <ul className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-3">
              {SECTIONS.map(({ slug, title, icon: Sign, now }, index) => (
                <li key={slug}>
                  <Link href={`/admin/settings/${slug}`} data-tone={toneAt(index)} className="panel group flex h-full items-center gap-4 p-4 transition hover:shadow-float md:p-5">
                    <span className="grid h-15 w-13 shrink-0 place-items-center rounded-t-full rounded-b-md bg-tone-soft pt-1 text-tone-text transition group-hover:bg-tone group-hover:text-on-tone">
                      <Sign size={25} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-xl font-semibold">{title}</span>
                      <span className={cx('line-clamp-2 text-sm', slug === 'contact' && !all.contact.whatsapp ? 'font-medium text-warn' : 'text-ink-2')}>
                        {slug === 'appearance' ? <Swatches {...all.appearance} /> : now(all, zones.data ?? [])}
                      </span>
                    </span>
                    <CaretLeft size={18} weight="bold" className="shrink-0 text-ink-3 transition group-hover:-translate-x-1 group-hover:text-ink" />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </Loaded>
    </>
  );
}

/** The sign on the door. The one setting that is changed in the middle of a busy evening. */
function DoorSign({ ordering }: { ordering: Settings['ordering'] }) {
  const { isAccepting, pausedMessage } = ordering;
  const turn = useSend((isOpen: boolean) => api('/admin/settings/ordering', { method: 'PUT', body: { ...ordering, isAccepting: isOpen } }), {
    done: (_, isOpen) => (isOpen ? 'عدنا نستقبل الطلبات' : 'توقف استقبال الطلبات'),
  });
  return (
    <section aria-label="استقبال الطلبات" className={cx('flex items-center justify-between gap-5 rounded-[1.25rem] px-5 py-4 md:px-7 md:py-5', isAccepting ? 'bg-good-soft' : 'bg-warn-soft')}>
      <div className="min-w-0">
        <h2 className="text-2xl">{isAccepting ? 'نستقبل الطلبات' : 'توقفنا عن استقبال الطلبات'}</h2>
        <p className="text-ink-2">{isAccepting ? 'زحمة في المطبخ؟ أوقفها من هنا، ويبقى الموقع مفتوحًا للتصفح.' : `يقرأ الزبون الآن: «${pausedMessage}»`}</p>
      </div>
      <QuickSwitch label="نستقبل الطلبات" isOn={isAccepting} onFlip={(isOpen) => turn.mutateAsync(isOpen)} />
    </section>
  );
}

function Swatches({ primary, secondary, accent, support }: Settings['appearance']) {
  return (
    <span className="mt-1 flex gap-1.5">
      {[primary, secondary, accent, support].map((colour, i) => <span key={i} className="h-5 w-8 rounded-t-full" style={{ background: colour }} />)}
    </span>
  );
}
