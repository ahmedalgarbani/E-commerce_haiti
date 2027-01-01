'use client';

import { CheckCircle, Ticket } from '@phosphor-icons/react/ssr';
import { toast } from '@/components/ui/toaster';
import { useTray } from '@/features/tray/tray-store';

/** One tap keeps the coupon for checkout; nobody has to remember or retype it. */
export function CouponButton({ code }: { code: string }) {
  const isKept = useTray((state) => state.coupon === code);
  const keep = useTray((state) => state.keepCoupon);
  return (
    <button
      type="button"
      onClick={() => {
        keep(isKept ? null : code);
        toast.done(isKept ? 'أزلنا الكوبون من طلبك' : `حفظنا الكوبون ${code} لطلبك`);
      }}
      aria-pressed={isKept}
      className="relative z-10 inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-dashed border-current px-4 font-semibold transition hover:bg-current/10 active:scale-95"
    >
      {isKept ? <CheckCircle size={20} weight="fill" /> : <Ticket size={20} weight="bold" />}
      <span dir="ltr">{code}</span>
    </button>
  );
}
