import { ProductPage } from '@/features/admin/catalog/product-page';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ProductPage id={(await params).id} />;
}
