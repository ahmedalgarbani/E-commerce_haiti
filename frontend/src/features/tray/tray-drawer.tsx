'use client';

import { ArrowLeft, Plus, Truck, UsersThree, WarningCircle } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { BillRow, TotalRow } from '@/components/bill-row';
import { Picture } from '@/components/picture';
import { ButtonLink } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { Stepper } from '@/components/ui/stepper';
import { Price } from '@/features/menu/price';
import { useMoney, useShop } from '@/features/shop/shop-context';
import type { Quote, QuotedLine } from '@/lib/api/types';
import { PEOPLE, plural } from '@/lib/format';
import { whyNoOrders } from '@/lib/opening';
import { useStored } from '@/lib/use-stored';
import { defaultChoices, estimate, peopleFed, toLine, type TrayLine } from './tray';
import { TrayPlates } from './tray-plates';
import { useTray } from './tray-store';
import { useQuote } from './use-quote';
import { WovenTray } from './woven-tray';

export function TrayDrawer() {
  const { lines, isOpen, close } = useTray();

  useStored(useTray.persist);

  return (
    <Sheet isOpen={isOpen} onClose={close} title="سفرتك" place="side">
      {lines.length === 0 ? <EmptyTray onLeave={close} /> : <FullTray lines={lines} isOpen={isOpen} onLeave={close} />}
    </Sheet>
  );
}

function EmptyTray({ onLeave }: { onLeave: () => void }) {
  return (
    <div className="grid flex-1 place-items-center px-8 pb-10 text-center">
      <div className="grid justify-items-center gap-5">
        <WovenTray className="w-60" />
        <p className="font-display text-2xl font-semibold">الطبق جاهز، باقي الأكل</p>
        <p className="text-ink-2">اختر من القائمة، أو خلّ الترتيب علينا.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <ButtonLink href="/menu" onClick={onLeave}>
            افتح القائمة
          </ButtonLink>
          <ButtonLink href="/#planner" look="soft" onClick={onLeave}>
            رتّبوا لي سفرة
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

function FullTray({ lines, isOpen, onLeave }: { lines: TrayLine[]; isOpen: boolean; onLeave: () => void }) {
  const shop = useShop();
  const { currency } = shop.general;
  const refusal = whyNoOrders(shop);
  const couponCode = useTray((state) => state.coupon);
  const { quote, problem } = useQuote(lines, { isActive: isOpen, couponCode });
  const money = useMoney();
  const people = peopleFed(lines);
  const total = quote?.total ?? estimate(lines);
  const hasProblem = quote?.lines.some((line) => line.problem) ?? false;

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6">
        <div className="sticky top-0 -z-10 mx-auto w-[min(17rem,70%)] pt-2">
          <TrayPlates lines={lines} />
        </div>
        {/* The list slides over the tray, and its edge fades so the tray keeps its shadow. */}
        <div className="relative bg-linear-to-b from-transparent to-raised to-[2.5rem] pt-8">
          {people > 0 && (
            <p className="mb-2 flex items-center justify-center gap-2 font-medium text-support-text">
              <UsersThree size={20} weight="duotone" />
              تكفي تقريبًا {plural(people, PEOPLE)}
            </p>
          )}
          <ul className="divide-y divide-line">
            {lines.map((line, i) => (
              <TrayRow key={line.key} line={line} quoted={quote?.lines[i]} />
            ))}
          </ul>
          <Complements lines={lines} />
        </div>
      </div>

      <footer className="border-t border-line bg-raised p-5 pt-4">
        <FreeDelivery subtotal={quote ? quote.subtotal - quote.itemDiscount : estimate(lines)} />
        {problem && <p className="mb-3 font-medium text-bad">{problem}</p>}
        <dl className="mb-3 grid gap-1">
          {quote && quote.orderDiscount > 0 && <BillRow label={wholeOrderOffers(quote)} className="text-good">−{money(quote.orderDiscount)}</BillRow>}
          <TotalRow total={total} hasUnpriced={lines.some((line) => line.kind === 'custom')} currency={currency} />
        </dl>
        {refusal ? (
          <p className="rounded-2xl bg-warn-soft px-4 py-3 text-center font-medium text-warn">{refusal} سفرتك محفوظة إلى أن ترجع.</p>
        ) : (
          <ButtonLink
            href="/checkout"
            size="lg"
            className="w-full"
            aria-disabled={hasProblem}
            onClick={(event) => (hasProblem ? event.preventDefault() : onLeave())}
          >
            {hasProblem ? 'راجع الأصناف غير المتوفرة' : 'أكمل الطلب'}
            {!hasProblem && <ArrowLeft size={20} weight="bold" />}
          </ButtonLink>
        )}
      </footer>
    </>
  );
}

/** The offers on the order as a whole. Those on a single dish already show in its own price. */
const wholeOrderOffers = ({ appliedOffers, lines }: Quote) =>
  appliedOffers.filter(({ title }) => !lines.some(({ offerTitle }) => offerTitle === title)).map(({ title }) => title).join(' + ') || 'الخصم';

function TrayRow({ line, quoted }: { line: TrayLine; quoted?: QuotedLine }) {
  const { currency } = useShop().general;
  const setQuantity = useTray((state) => state.setQuantity);
  const close = useTray((state) => state.close);
  const isCustom = line.kind === 'custom';
  const details = isCustom ? line.ingredients.join('، ') || line.details : [...line.choiceNames, line.note].filter(Boolean).join('، ');
  const full = isCustom ? 0 : (quoted?.unitPrice ?? line.unitPrice) * line.quantity;

  return (
    <li className="flex items-start gap-3 py-4">
      <div className="min-w-0 flex-1">
        <p className="font-display text-lg leading-snug font-semibold">
          {isCustom ? line.title : <Link href={`/menu/${line.slug}`} onClick={close} className="link">{line.name}</Link>}
        </p>
        {details && <p className="line-clamp-2 text-sm text-ink-2">{details}</p>}
        <p className="mt-1 font-medium text-tone-text">
          {isCustom ? 'السعر يُتفق عليه في الواتساب' : <Price final={full - (quoted?.discount ?? 0)} full={full} currency={currency} />}
        </p>
        {quoted?.problem && (
          <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-bad">
            <WarningCircle size={17} weight="fill" className="shrink-0" />
            {quoted.problem}
          </p>
        )}
      </div>
      <Stepper value={line.quantity} onChange={(next) => setQuantity(line.key, next)} label={`كمية ${isCustom ? line.title : line.name}`} canRemove size="sm" />
    </li>
  );
}

const PROMPTS = { drink: 'باقي شيء يُشرب؟', side: 'شيء يُغمس فيه؟' };

/** Suggests only what the tray is missing, and never more than one kind at a time. */
function Complements({ lines }: { lines: TrayLine[] }) {
  const { complements } = useShop();
  const money = useMoney();
  const add = useTray((state) => state.add);
  const courses = new Set(lines.map((line) => (line.kind === 'product' ? line.course : 'main')));
  const missing = (['drink', 'side'] as const).find((course) => !courses.has(course) && complements.some((c) => c.course === course));
  if (!missing) return null;

  return (
    <section className="mt-3 rounded-2xl bg-sunken p-4">
      <h3 className="mb-3 text-lg">{PROMPTS[missing]}</h3>
      <ul className="grid gap-2">
        {complements
          .filter((c) => c.course === missing)
          .slice(0, 3)
          .map(({ item, course }) => (
            <li key={item.id} className="flex items-center gap-3">
              {item.images[0] && <Picture src={item.images[0]} alt="" sizes="3.5rem" className="size-13 object-contain" />}
              <span className="min-w-0 flex-1 truncate font-medium">{item.name}</span>
              <span className="text-sm text-ink-2">{money(item.finalPrice)}</span>
              <button
                type="button"
                aria-label={`أضف ${item.name}`}
                className="grid size-10 place-items-center rounded-full bg-tone text-on-tone transition active:scale-90"
                onClick={() => add(toLine(item, course, defaultChoices(item), 1))}
              >
                <Plus size={18} weight="bold" />
              </button>
            </li>
          ))}
      </ul>
    </section>
  );
}

function FreeDelivery({ subtotal }: { subtotal: number }) {
  const { freeDeliveryFrom } = useShop();
  const money = useMoney();
  if (!freeDeliveryFrom) return null;
  const left = freeDeliveryFrom - subtotal;
  return (
    <div className="mb-4">
      <p className="mb-1.5 flex items-center gap-2 text-sm font-medium">
        <Truck size={20} weight="duotone" className="text-support-text" />
        {left > 0 ? `باقي ${money(left)} ويصير التوصيل علينا` : 'التوصيل علينا'}
      </p>
      <div className="h-2 overflow-hidden rounded-full bg-sunken">
        <div className="h-full rounded-full bg-support transition-[width] duration-500" style={{ width: `${Math.min(100, (subtotal / freeDeliveryFrom) * 100)}%` }} />
      </div>
    </div>
  );
}

