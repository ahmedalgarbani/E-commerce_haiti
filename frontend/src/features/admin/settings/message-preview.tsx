import { money } from '@/lib/format';
import { useFormats } from '../session';

/** The order message as it reaches the restaurant, around the two lines that can be changed. */
export function MessagePreview({ intro, paymentNote }: { intro: string; paymentNote: string }) {
  const { currency } = useFormats();
  return (
    <figure>
      <figcaption className="mb-2 font-display text-xl font-semibold">كما تصلك الرسالة</figcaption>
      <div className="rounded-3xl bg-support-soft p-4">
        <div className="rounded-2xl rounded-ss-sm bg-raised px-4 py-3 text-[0.9375rem] leading-relaxed shadow-[0_1px_2px_rgb(20_10_12/0.14)]">
          <p className="font-bold">طلب جديد رقم 1042</p>
          {intro && <Changeable>{intro}</Changeable>}
          <p className="mt-3">الاسم: أم خالد<br />نوع الطلب: توصيل<br />المنطقة: حدة</p>
          <p className="mt-3 font-bold">الأصناف</p>
          <p>2 × سلتة باللحم: {money(5000, currency)}</p>
          <p className="mt-3 font-bold">الإجمالي: {money(5000, currency)}</p>
          {paymentNote && <Changeable>{paymentNote}</Changeable>}
          <p className="mt-3 text-info">متابعة الطلب: رابط الطلب</p>
        </div>
      </div>
    </figure>
  );
}

const Changeable = ({ children }: { children: string }) => <p className="-mx-1.5 rounded-md bg-accent-soft px-1.5 break-words">{children}</p>;
