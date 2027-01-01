import { OfferPage } from '@/features/admin/offers/offer-page';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <OfferPage id={(await params).id} />;
}
