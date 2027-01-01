import type { Metadata } from 'next';
import { ClosedWindow } from '@/components/closed-window';
import { StructuredData } from '@/components/structured-data';
import { ButtonLink } from '@/components/ui/button';
import { MenuExplorer } from '@/features/menu/menu-explorer';
import { getMenu, getStorefront } from '@/lib/api/server';
import { menuData } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const { categories } = await getMenu();
  return {
    title: 'القائمة والأسعار',
    description: [...categories.map((category) => category.name), 'كل الأصناف بأسعارها. اطلب مباشرة عبر الواتساب دون حساب.'].join('، '),
    alternates: { canonical: '/menu' },
  };
}

export default async function MenuPage() {
  const [menu, { general, ordering }] = await Promise.all([getMenu(), getStorefront()]);
  if (menu.categories.length === 0) {
    return (
      <ClosedWindow title="القائمة قيد التجهيز" text="نضيف أصنافنا وأسعارها هذه الأيام. ارجع لنا قريبًا.">
        {ordering.allowCustomDish && <ButtonLink href="/custom">اطلب على كيفك</ButtonLink>}
      </ClosedWindow>
    );
  }
  return (
    <>
      <StructuredData data={menuData(menu, general.currency.code)} />
      <MenuExplorer categories={menu.categories} />
    </>
  );
}
