'use client';

import { Trash } from '@phosphor-icons/react/ssr';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useRead } from '../data';
import type { AdminOffer } from '../types';
import { Loaded, Nothing, RowsSkeleton } from '../ui/loaded';
import { PageTitle } from '../ui/page-title';
import { OfferForm } from './offer-form';
import { blankOffer, likeOffer, valuesOf } from './offer-values';
import { StateBadge } from './state';
import { useRemoveOffer } from './use-remove-offer';

const BACK = { href: '/admin/offers', label: 'العروض' };
const SKELETON = <div className="panel"><RowsSkeleton /></div>;

export function OfferPage({ id }: { id: string }) {
  const router = useRouter();
  const [now] = useState(() => new Date().toISOString());
  const offers = useRead<AdminOffer[]>('/offers');
  const remove = useRemoveOffer(() => router.replace(BACK.href));
  return (
    <Loaded query={offers} skeleton={SKELETON}>
      {(list) => {
        const offer = list.find((one) => one.id === id);
        if (!offer) return <><PageTitle title="العرض غير موجود" back={BACK} /><div className="panel"><Nothing title="ربما حذفه أحد زملائك" /></div></>;
        return (
          <>
            <PageTitle title={offer.title} back={BACK} note={<StateBadge state={offer.state} />}>
              <Button look="ghost" onClick={() => void remove(offer)} className="text-bad!"><Trash size={19} />احذفه</Button>
            </PageTitle>
            <OfferForm key={offer.id} offer={offer} initial={valuesOf(offer)} now={now} />
          </>
        );
      }}
    </Loaded>
  );
}

interface NewProps {
  /** An existing offer to start out like. */
  from?: string;
  /** Read on the server, so the page is drawn the same there and here. */
  now: string;
}

export function NewOfferPage({ from, now }: NewProps) {
  const offers = useRead<AdminOffer[]>('/offers', undefined, { enabled: from !== undefined });
  const model = offers.data?.find(({ id }) => id === from);
  return (
    <>
      <PageTitle title="عرض جديد" back={BACK} />
      {from && offers.isPending ? SKELETON : <OfferForm offer={null} initial={model ? likeOffer(model, now) : blankOffer(now)} now={now} />}
    </>
  );
}
