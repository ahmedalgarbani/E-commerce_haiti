import { FacebookLogo, InstagramLogo, MapPin, Phone, SnapchatLogo, TiktokLogo, WhatsappLogo, XLogo } from '@phosphor-icons/react/ssr';
import type { Icon } from '@phosphor-icons/react';
import Link from 'next/link';
import type { Storefront } from '@/lib/api/types';
import { wallClock, WEEKDAYS } from '@/lib/format';
import { Brand } from './brand';
import { Skyline } from './skyline';

/** Neighbouring days with the same hours read as one line: السبت إلى الخميس. */
export function groupHours(days: Storefront['hours']['days']): { label: string; text: string }[] {
  const groups: { first: number; last: number; text: string }[] = [];
  days.forEach((day, index) => {
    const text = day.isClosed ? 'مغلق' : `${wallClock(day.open)} – ${wallClock(day.close)}`;
    const previous = groups.at(-1);
    if (previous?.text === text) previous.last = index;
    else groups.push({ first: index, last: index, text });
  });
  return groups.map(({ first, last, text }) => ({
    label: last - first === 6 ? 'كل يوم' : first === last ? WEEKDAYS[first]! : `${WEEKDAYS[first]} إلى ${WEEKDAYS[last]}`,
    text,
  }));
}

export function Footer({ shop, hiddenLinks }: { shop: Storefront; hiddenLinks: string[] }) {
  const { general, contact, hours } = shop;
  const social: [string, string, Icon][] = [
    [contact.instagram, 'إنستغرام', InstagramLogo],
    [contact.facebook, 'فيسبوك', FacebookLogo],
    [contact.tiktok, 'تيك توك', TiktokLogo],
    [contact.snapchat, 'سناب شات', SnapchatLogo],
    [contact.x, 'إكس', XLogo],
  ];
  const links = [
    ['/menu', 'القائمة'],
    ['/custom', 'اطلب على كيفك'],
    ['/offers', 'العروض'],
    ['/events', 'الفعاليات'],
    ['/orders', 'طلباتي'],
    ['/about', 'عن المطعم'],
  ].filter(([href]) => !hiddenLinks.includes(href!));

  return (
    <footer className="mt-24 md:mt-32">
      <Skyline />
      <div className="bg-street pb-28 text-on-street md:pb-10">
        <div className="shell grid gap-10 pt-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.1fr_1.2fr]">
          <div>
            <Brand general={general} />
            <p className="mt-4 max-w-xs opacity-85">{general.tagline}</p>
            <div className="mt-5 flex gap-1.5">
              {social.map(([href, label, SocialIcon]) => href && (
                <a key={label} href={href} target="_blank" rel="noopener" aria-label={label} className="grid size-11 place-items-center rounded-full border border-current/25 transition hover:bg-current/10">
                  <SocialIcon size={21} />
                </a>
              ))}
            </div>
          </div>
          <nav aria-label="روابط الموقع">
            <h2 className="mb-3 text-xl">الموقع</h2>
            <ul className="grid gap-2">
              {links.map(([href, label]) => (
                <li key={href}><Link href={href!} className="link">{label}</Link></li>
              ))}
            </ul>
          </nav>
          <div>
            <h2 className="mb-3 text-xl">أوقات العمل</h2>
            <dl className="grid gap-2">
              {groupHours(hours.days).map(({ label, text }) => (
                <div key={label}>
                  <dt className="inline font-semibold">{label}: </dt>
                  <dd className="inline">{text}</dd>
                </div>
              ))}
            </dl>
            {hours.note && <p className="mt-2 text-sm opacity-85">{hours.note}</p>}
          </div>
          <address className="not-italic">
            <h2 className="mb-3 text-xl">زورنا أو كلّمنا</h2>
            <ul className="grid gap-2.5">
              {contact.address && (
                <li className="flex gap-2.5">
                  <MapPin size={22} className="mt-1 shrink-0" />
                  {contact.mapUrl ? <a href={contact.mapUrl} target="_blank" rel="noopener" className="link">{contact.address}</a> : contact.address}
                </li>
              )}
              {contact.whatsapp && (
                <li className="flex gap-2.5">
                  <WhatsappLogo size={22} className="mt-1 shrink-0" />
                  <a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener" className="link" dir="ltr">+{contact.whatsapp}</a>
                </li>
              )}
              {contact.phone && (
                <li className="flex gap-2.5">
                  <Phone size={22} className="mt-1 shrink-0" />
                  <a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`} className="link" dir="ltr">{contact.phone}</a>
                </li>
              )}
            </ul>
          </address>
        </div>
        <p className="shell mt-12 border-t border-current/15 pt-5 text-sm opacity-80">© {general.name}</p>
      </div>
    </footer>
  );
}
