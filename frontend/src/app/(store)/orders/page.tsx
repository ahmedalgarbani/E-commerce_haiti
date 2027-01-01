import type { Metadata } from 'next';
import { PageHead } from '@/components/page-head';
import { MyOrders } from '@/features/order/my-orders';

export const metadata: Metadata = { title: 'طلباتي', robots: { index: false } };

export default function OrdersPage() {
  return (
    <>
      <PageHead title="طلباتي" />
      <MyOrders />
    </>
  );
}
