import { ChatCircleText, Clock, House, MagnifyingGlass, MapPin, Moped, PaintBrushBroad, ShoppingBag, Storefront } from '@phosphor-icons/react/ssr';
import type { Icon } from '@phosphor-icons/react';
import type { Settings, Zone } from '@/lib/api/types';
import { groupHours } from '@/lib/opening';

export const BACK = { href: '/admin/settings', label: 'الإعدادات' };

interface Section {
  slug: string;
  title: string;
  icon: Icon;
  /** How it stands now, so most questions are answered without opening it. */
  now: (settings: Settings, zones: Zone[]) => string;
}

const list = (words: (string | false)[]) => words.filter(Boolean).join('، ');

/** Ends a sentence that lists what is switched on. */
const ways = ({ allowDelivery, allowPickup, allowDineIn }: Settings['ordering']) => list([allowDelivery && 'توصيل', allowPickup && 'استلام', allowDineIn && 'تناول في المطعم']);

function zonesNow(zones: Zone[]): string {
  const active = zones.filter(({ isActive }) => isActive).map(({ name }) => name);
  if (active.length === 0) return 'لا منطقة مفتوحة، فلا أحد يستطيع طلب التوصيل';
  return active.length > 4 ? `${active.slice(0, 4).join('، ')}، وغيرها` : active.join('، ');
}

/** In the order a new restaurant needs them. */
export const SECTIONS = [
  { slug: 'general', title: 'بيانات المطعم', icon: Storefront, now: ({ general }) => list([general.name, general.tagline]) },
  { slug: 'contact', title: 'الواتساب والتواصل', icon: MapPin, now: ({ contact }) => (contact.whatsapp ? list([`‎+${contact.whatsapp}`, contact.city]) : 'رقم الواتساب ناقص، والطلبات لا تصل بدونه') },
  { slug: 'hours', title: 'أوقات العمل', icon: Clock, now: ({ hours }) => groupHours(hours.days).map(({ label, text }) => `${label}: ${text}`).join('، ') },
  { slug: 'ordering', title: 'الطلبات والرسالة', icon: ShoppingBag, now: ({ ordering }) => `${ways(ordering)}${ordering.allowCustomDish ? '، والأطباق الخاصة' : ''}` },
  { slug: 'zones', title: 'مناطق التوصيل', icon: Moped, now: (_, zones) => zonesNow(zones) },
  { slug: 'appearance', title: 'الألوان والمظهر', icon: PaintBrushBroad, now: () => 'ألوان الموقع، والوضع الليلي' },
  { slug: 'home', title: 'الصفحة الرئيسية', icon: House, now: ({ home }) => list([`«${home.title}»`, home.announcement && `الإعلان: ${home.announcement}`]) },
  { slug: 'reviews', title: 'التقييمات', icon: ChatCircleText, now: ({ reviews }) => (!reviews.isEnabled ? 'متوقفة' : reviews.autoPublish ? 'تظهر فور كتابتها' : 'تظهر بعد موافقتك') },
  { slug: 'seo', title: 'محركات البحث', icon: MagnifyingGlass, now: ({ seo }) => (seo.isIndexable ? seo.title : 'الموقع مخفي عن محركات البحث') },
] as const satisfies Section[];

export type SectionSlug = (typeof SECTIONS)[number]['slug'];
export const isSection = (slug: string): slug is SectionSlug => SECTIONS.some((section) => section.slug === slug);
