import { NewProductPage } from '@/features/admin/catalog/product-page';

export default async function Page({ searchParams }: { searchParams: Promise<{ categoryId?: string }> }) {
  return <NewProductPage startIn={(await searchParams).categoryId} />;
}
