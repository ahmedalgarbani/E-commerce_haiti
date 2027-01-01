import { notFound } from 'next/navigation';
import { SectionPage } from '@/features/admin/settings/section-page';
import { isSection } from '@/features/admin/settings/sections';

export default async function Page({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!isSection(section)) notFound();
  return <SectionPage key={section} slug={section} />;
}
