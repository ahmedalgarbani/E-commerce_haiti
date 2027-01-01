import { dateAndTime } from '@/lib/format';
import type { OrderStatus, OrderType, TrackedOrder } from '@/lib/api/types';

export interface Step {
  status: OrderStatus;
  label: string;
}

const START: Step[] = [
  { status: 'pending', label: 'سجّلناه' },
  { status: 'confirmed', label: 'أكدناه' },
  { status: 'preparing', label: 'على النار' },
];

const STEPS: Record<OrderType, Step[]> = {
  delivery: [...START, { status: 'out_for_delivery', label: 'في الطريق' }, { status: 'completed', label: 'وصلك' }],
  pickup: [...START, { status: 'ready', label: 'جاهز' }, { status: 'completed', label: 'استلمته' }],
  dine_in: [...START, { status: 'ready', label: 'جاهز' }, { status: 'completed', label: 'على سفرتك' }],
};

/** Nothing will change any more, so there is nothing to wait for. */
export const isOver = (status: OrderStatus) => status === 'completed' || status === 'cancelled' || status === 'abandoned';

/** The windows of the house, and how many of them are lit. None are lit for an order that went nowhere. */
export function progressOf({ type, status, history }: Pick<TrackedOrder, 'type' | 'status' | 'history'>) {
  const steps = STEPS[type];
  // A delivery that is ready still waits for its driver, which the customer sees as the kitchen's step.
  const shown = type === 'delivery' && status === 'ready' ? 'preparing' : status;
  return {
    reached: steps.findIndex((step) => step.status === shown),
    steps: steps.map((step) => ({ ...step, at: history.findLast((entry) => entry.status === step.status)?.at ?? null })),
  };
}

const READY: Record<OrderType, [title: string, text: string]> = {
  delivery: ['طلبك جاهز', 'ينتظر المندوب ليخرج به إليك.'],
  pickup: ['طلبك جاهز، تفضّل خذه', 'ينتظرك في المطعم.'],
  dine_in: ['طلبك جاهز', 'دقيقة ويكون على طاولتك.'],
};

/** Where the order stands, told to the person who placed it. */
export function storyOf(order: TrackedOrder, timeZone: string): { title: string; text: string } {
  const name = order.customerName.trim().split(/\s+/)[0]!;
  switch (order.status) {
    case 'pending':
      return {
        title: `حفظنا طلبك يا ${name}`,
        text: order.whatsappUrl
          ? 'باقي خطوة: أرسل لنا الرسالة الجاهزة في الواتساب. نتفق فيها على الدفع، ثم نبدأ.'
          : 'نكلمك على رقمك لنؤكد الطلب ونتفق على الدفع، ثم نبدأ.',
      };
    case 'confirmed':
      return {
        title: 'أكدنا طلبك',
        text: order.scheduledFor ? `موعده ${dateAndTime(order.scheduledFor, timeZone)}، ونجهزه في وقته.` : 'جاء دوره في المطبخ.',
      };
    case 'preparing':
      return { title: 'طلبك على النار', text: 'المطبخ يجهزه الآن.' };
    case 'ready': {
      const [title, text] = READY[order.type];
      return { title, text };
    }
    case 'out_for_delivery':
      return { title: 'طلبك في الطريق إليك', text: 'خلّ جوالك قريب، قد يتصل بك المندوب.' };
    case 'completed':
      return { title: `بالعافية يا ${name}`, text: 'نتمنى أنه أعجبك. رأيك في الأصناف يساعد غيرك يختار.' };
    case 'cancelled':
      return { title: 'أُلغي هذا الطلب', text: 'إذا كان الإلغاء بالخطأ فكلّمنا، أو أعد الطلب بضغطة واحدة.' };
    case 'abandoned':
      return { title: 'هذا الطلب لم يكتمل', text: 'ما وصلتنا رسالته في الواتساب. أعده بضغطة واحدة إذا ما زلت تشتيه.' };
  }
}
