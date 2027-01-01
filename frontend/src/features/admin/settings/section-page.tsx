'use client';

import type { ReactNode } from 'react';
import type { Settings } from '@/lib/api/types';
import { useRead } from '../data';
import { Loaded, RowsSkeleton } from '../ui/loaded';
import { PageTitle } from '../ui/page-title';
import { AppearanceForm } from './appearance-form';
import { ContactForm } from './contact-form';
import { GeneralForm } from './general-form';
import { HomeForm } from './home-form';
import { HoursForm } from './hours-form';
import { OrderingForm } from './ordering-form';
import { ReviewsForm } from './reviews-form';
import { BACK, SECTIONS, type SectionSlug } from './sections';
import { SeoForm } from './seo-form';
import { ZonesPage } from './zones-page';

const FORMS: Record<Exclude<SectionSlug, 'zones'>, (settings: Settings) => ReactNode> = {
  general: ({ general }) => <GeneralForm initial={general} />,
  contact: ({ contact }) => <ContactForm initial={contact} />,
  hours: ({ hours }) => <HoursForm initial={hours} />,
  ordering: ({ ordering }) => <OrderingForm initial={ordering} />,
  appearance: ({ appearance }) => <AppearanceForm initial={appearance} />,
  home: ({ home }) => <HomeForm initial={home} />,
  reviews: ({ reviews }) => <ReviewsForm initial={reviews} />,
  seo: ({ seo }) => <SeoForm initial={seo} />,
};

export function SectionPage({ slug }: { slug: SectionSlug }) {
  return slug === 'zones' ? <ZonesPage /> : <FormPage slug={slug} />;
}

function FormPage({ slug }: { slug: keyof typeof FORMS }) {
  const settings = useRead<Settings>('/settings');
  return (
    <>
      <PageTitle title={SECTIONS.find((section) => section.slug === slug)!.title} back={BACK} />
      <Loaded query={settings} skeleton={<div className="panel"><RowsSkeleton /></div>}>{FORMS[slug]}</Loaded>
    </>
  );
}
