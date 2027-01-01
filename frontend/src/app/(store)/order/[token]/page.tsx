import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { OrderView } from '@/features/order/order-view';
import { getMenu, getOrder } from '@/lib/api/server';

interface Props {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ open?: string }>;
}

/** The address is the key to the order, so search engines must not keep it and other sites must not see it. */
export const metadata: Metadata = { title: 'متابعة الطلب', robots: { index: false, follow: false }, referrer: 'no-referrer' };

export default async function OrderPage({ params, searchParams }: Props) {
  const [{ token }, { open }, menu] = await Promise.all([params, searchParams, getMenu()]);
  const order = await getOrder(token);
  if (!order) notFound();
  const ordered = new Set(order.items.map((item) => item.productId));
  const slugs = Object.fromEntries(menu.categories.flatMap(({ products }) => products.filter(({ id }) => ordered.has(id)).map(({ id, slug }) => [id, slug])));
  return <OrderView key={token} initial={order} isFresh={open === '1'} slugs={slugs} />;
}
