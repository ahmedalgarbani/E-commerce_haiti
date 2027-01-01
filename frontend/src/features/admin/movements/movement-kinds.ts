import { ArrowUUpLeft, ClipboardText, Eye, ForkKnife, Plus, Receipt, SignIn, SignOut, Tag, Trash } from '@phosphor-icons/react/ssr';
import type { Icon } from '@phosphor-icons/react';
import type { OrderMovement, ProductMovementType } from '../types';

export const PRODUCT_MOVES: Record<ProductMovementType, { label: string; icon: Icon }> = {
  sale: { label: 'بيع', icon: Receipt },
  sale_return: { label: 'عاد من طلب', icon: ArrowUUpLeft },
  stock_in: { label: 'دخلت كمية', icon: SignIn },
  stock_out: { label: 'خرجت كمية', icon: SignOut },
  adjustment: { label: 'جرد', icon: ClipboardText },
  price: { label: 'تغيّر السعر', icon: Tag },
  availability: { label: 'تغيّر التوفر', icon: ForkKnife },
  visibility: { label: 'تغيّر الظهور', icon: Eye },
  created: { label: 'أُضيف', icon: Plus },
  removed: { label: 'حُذف', icon: Trash },
};

export const ORDER_MOVES: Record<OrderMovement['type'], string> = {
  status: 'تغيّر الحالة',
  payment: 'الدفع',
  pricing: 'تعديل الطلب',
  whatsapp: 'فتح الواتساب',
  note: 'ملاحظات',
};
