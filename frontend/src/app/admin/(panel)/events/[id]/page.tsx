import { EventPage } from '@/features/admin/events/event-page';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <EventPage id={(await params).id} />;
}
