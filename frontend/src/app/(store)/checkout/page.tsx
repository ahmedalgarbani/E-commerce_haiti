import type { Metadata } from 'next';
import { PageHead } from '@/components/page-head';
import { CheckoutForm } from '@/features/checkout/checkout-form';

export const metadata: Metadata = { title: 'إتمام الطلب', robots: { index: false } };

export default function CheckoutPage() {
  return (
    <div className="max-lg:pb-16">
      <PageHead title="إتمام الطلب" />
      <CheckoutForm />
    </div>
  );
}
