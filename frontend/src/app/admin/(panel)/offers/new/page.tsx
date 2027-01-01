import { NewOfferPage } from '@/features/admin/offers/offer-page';

export default async function Page({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  return <NewOfferPage from={(await searchParams).from} now={new Date().toISOString()} />;
}
