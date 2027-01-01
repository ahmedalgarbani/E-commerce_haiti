import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHead } from '@/components/page-head';
import { CustomForm } from '@/features/custom/custom-form';
import { getStorefront } from '@/lib/api/server';

export const metadata: Metadata = {
  title: 'اطلب طبقًا على كيفك',
  description: 'طبق غير موجود في القائمة؟ اكتب اسمه ومكوناته وعدد الأشخاص، ونطبخه لك ونرد عليك بالسعر في الواتساب.',
  alternates: { canonical: '/custom' },
};

export default async function CustomDishPage({ searchParams }: { searchParams: Promise<{ dish?: string | string[] }> }) {
  const [{ ordering }, { dish }] = await Promise.all([getStorefront(), searchParams]);
  if (!ordering.allowCustomDish) notFound();
  const name = typeof dish === 'string' ? dish.trim().slice(0, 80) : '';
  return (
    <div data-tone="primary">
      <PageHead title="على كيفك">اكتب اللي في بالك، والباقي على المطبخ.</PageHead>
      <CustomForm key={name} startingName={name} />
    </div>
  );
}
