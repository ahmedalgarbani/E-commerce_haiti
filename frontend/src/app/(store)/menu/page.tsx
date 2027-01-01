import type { Metadata } from 'next';
import { StructuredData } from '@/components/structured-data';
import { MenuExplorer } from '@/features/menu/menu-explorer';
import { getMenu, getStorefront } from '@/lib/api/server';
import { menuData } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const { categories } = await getMenu();
  return {
    title: 'القائمة والأسعار',
    description: `${categories.map((category) => category.name).join('، ')}: كل الأصناف بأسعارها، واطلب مباشرة عبر الواتساب دون حساب.`,
    alternates: { canonical: '/menu' },
  };
}

export default async function MenuPage() {
  const [menu, { general }] = await Promise.all([getMenu(), getStorefront()]);
  return (
    <>
      <StructuredData data={menuData(menu, general.currency.code)} />
      <MenuExplorer categories={menu.categories} />
    </>
  );
}
