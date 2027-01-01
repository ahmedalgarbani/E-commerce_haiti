import { NewEventPage } from '@/features/admin/events/event-page';

export default async function Page({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  return <NewEventPage from={(await searchParams).from} now={new Date().toISOString()} />;
}
