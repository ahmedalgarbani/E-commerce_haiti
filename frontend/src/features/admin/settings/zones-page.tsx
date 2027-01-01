'use client';

import { ArrowsDownUp, DotsThreeVertical, PencilSimple, Plus, Trash } from '@phosphor-icons/react/ssr';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api/browser';
import type { Zone } from '@/lib/api/types';
import { minutes } from '@/lib/format';
import { useRead, useSend } from '../data';
import { useFormats } from '../session';
import { ArrangeSheet } from '../ui/arrange-sheet';
import { askFirst } from '../ui/confirm';
import { Loaded, Nothing } from '../ui/loaded';
import { PageTitle } from '../ui/page-title';
import { PopupMenu } from '../ui/popup-menu';
import { QuickSwitch } from '../ui/quick-switch';
import { Table } from '../ui/table';
import { BACK } from './sections';
import { ZoneSheet } from './zone-sheet';

type Open = { kind: 'edit'; zone: Zone | null } | { kind: 'arrange' } | null;

const save = ({ id, name, fee, minOrder, etaMinutes, isActive }: Zone) => api(`/admin/zones/${id}`, { method: 'PUT', body: { name, fee, minOrder, etaMinutes, isActive } });

export function ZonesPage() {
  const { money } = useFormats();
  const zones = useRead<Zone[]>('/zones');
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);
  const change = useSend(save);
  const remove = useSend(({ id }: Zone) => api(`/admin/zones/${id}`, { method: 'DELETE' }), { done: (_, { name }) => `حُذفت منطقة «${name}»` });
  const askToRemove = async (zone: Zone) => {
    if (await askFirst({ title: `حذف منطقة ${zone.name}؟`, text: 'الطلبات السابقة تبقى كما هي. إن كان التوقف مؤقتًا فأوقفها بدل حذفها.', action: 'احذفها' })) remove.mutate(zone);
  };

  return (
    <>
      <PageTitle title="مناطق التوصيل" back={BACK} note="يختار الزبون منطقته، فتُضاف رسومها إلى طلبه.">
        {zones.data && zones.data.length > 1 && (
          <Button look="outline" onClick={() => setOpen({ kind: 'arrange' })}>
            <ArrowsDownUp size={19} weight="bold" />
            رتّبها
          </Button>
        )}
        <Button onClick={() => setOpen({ kind: 'edit', zone: null })}>
          <Plus size={19} weight="bold" />
          أضف منطقة
        </Button>
      </PageTitle>
      <div className="panel overflow-hidden">
        <Loaded query={zones}>
          {(list) =>
            list.length === 0 ? (
              <Nothing title="لا مناطق توصيل بعد"><p>أضف الأحياء التي تصلون إليها ورسوم كل منها. من دونها لا يستطيع الزبون اختيار التوصيل.</p></Nothing>
            ) : (
              <Table
                label="مناطق التوصيل"
                rows={list}
                keyOf={({ id }) => id}
                columns={[
                  { head: 'المنطقة', onPhone: 'main', cell: (zone) => <button type="button" onClick={() => setOpen({ kind: 'edit', zone })} className="text-start text-base font-semibold hover:underline max-md:-my-2 max-md:py-2">{zone.name}</button> },
                  { head: 'الرسوم', isNumber: true, onPhone: 'side', cell: ({ fee }) => (fee > 0 ? money(fee) : 'مجاني') },
                  { head: 'أقل طلب', isNumber: true, onPhone: 'hidden', cell: ({ minOrder }) => (minOrder > 0 ? money(minOrder) : <span className="text-ink-3">بلا حد</span>) },
                  { head: 'المدة', onPhone: 'line', cell: ({ etaMinutes, minOrder }) => <span>نحو {minutes(etaMinutes)}{minOrder > 0 && <span className="md:hidden">، وأقل طلب {money(minOrder)}</span>}</span> },
                  {
                    head: 'نوصل إليها',
                    onPhone: 'line',
                    className: 'md:w-44',
                    cell: (zone) => (
                      <span className="flex flex-1 items-center justify-between gap-4">
                        <QuickSwitch label={`نوصل إلى ${zone.name}`} isOn={zone.isActive} onFlip={(isActive) => change.mutateAsync({ ...zone, isActive })} />
                        <PopupMenu label={`خيارات ${zone.name}`} trigger={<DotsThreeVertical size={22} weight="bold" />} triggerClassName="-my-2 -me-2">
                          <button type="button" onClick={() => setOpen({ kind: 'edit', zone })} className="popup-item"><PencilSimple size={20} />عدّلها</button>
                          <button type="button" onClick={() => void askToRemove(zone)} className="popup-item text-bad"><Trash size={20} />احذفها</button>
                        </PopupMenu>
                      </span>
                    ),
                  },
                ]}
              />
            )
          }
        </Loaded>
      </div>
      <ZoneSheet isOpen={open?.kind === 'edit'} zone={open?.kind === 'edit' ? open.zone : null} onClose={close} />
      <ArrangeSheet
        isOpen={open?.kind === 'arrange'}
        title="ترتيب المناطق"
        things={(zones.data ?? []).map(({ id, name }) => ({ id, label: name }))}
        save={(ids) => api('/admin/zones/order', { method: 'PUT', body: { ids } })}
        onClose={close}
      />
    </>
  );
}
