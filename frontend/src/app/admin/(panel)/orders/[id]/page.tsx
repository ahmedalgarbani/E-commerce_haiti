import { OrderPage } from '@/features/admin/orders/order-page';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <OrderPage id={(await params).id} />;
}
