import { MapPin, Phone, WhatsappLogo } from '@phosphor-icons/react/ssr';
import type { Metadata } from 'next';
import { PageHead } from '@/components/page-head';
import { groupHours } from '@/features/shop/footer';
import { getStorefront } from '@/lib/api/server';
import type { Storefront } from '@/lib/api/types';
import { minutes, money } from '@/lib/format';

export async function generateMetadata(): Promise<Metadata> {
  const { general, contact } = await getStorefront();
  return {
    title: 'عن المطعم وأوقات العمل',
    description: `${general.name}، ${contact.address || contact.city}. أوقات العمل ومناطق التوصيل ورسومها وطريقة الطلب والدفع.`,
    alternates: { canonical: '/about' },
  };
}

function questions({ ordering, zones }: Storefront): [question: string, answer: string][] {
  const ways = [ordering.allowDelivery && 'نوصله لك', ordering.allowPickup && 'تستلمه من المطعم', ordering.allowDineIn && 'تأكله عندنا'].filter(Boolean);
  return [
    ['كيف أطلب؟', `أضف ما تحب إلى سفرتك ثم أكمل الطلب. نسجله عندنا، ونفتح لك الواتساب برسالة جاهزة ترسلها لنا. ويمكن أن ${ways.join(' أو ')}.`],
    ['كيف أدفع؟', ordering.paymentNote],
    ...(ordering.allowCustomDish ? ([['أريد طبقًا غير موجود في القائمة', 'افتح «على كيفك» واكتب اسم الطبق ومكوناته وعدد الأشخاص. نقرأ طلبك ونرد عليك بالسعر والموعد.']] as [string, string][]) : []),
    ...(ordering.allowDelivery && zones.length > 0 ? ([['منطقتي غير موجودة في القائمة', 'راسلنا في الواتساب قبل الطلب، وغالبًا نجد لها حلًا.']] as [string, string][]) : []),
    ['هل أحتاج حسابًا؟', 'لا. الطلب والمتابعة دون حساب. الحساب فقط لمن يريد أن يكتب تقييمًا.'],
  ];
}

export default async function AboutPage() {
  const shop = await getStorefront();
  const { general, contact, hours, zones, ordering } = shop;
  return (
    <>
      <PageHead title={general.name}>{general.tagline}</PageHead>
      <div className="shell grid grid-cols-1 gap-x-20 gap-y-14 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="grid content-start gap-14">
          {general.about && <p className="max-w-prose text-xl leading-loose whitespace-pre-line">{general.about}</p>}
          <section aria-labelledby="questions-title">
            <h2 id="questions-title" className="mb-5 text-4xl">أسئلة تتكرر</h2>
            <div className="divide-y divide-line border-y border-line">
              {questions(shop).map(([question, answer]) => answer && (
                <details key={question} className="group py-1">
                  <summary className="flex min-h-14 items-center justify-between gap-4 font-display text-xl font-semibold marker:content-none">
                    {question}
                    <span className="text-3xl leading-none font-normal text-tone-text transition duration-300 group-open:rotate-45" aria-hidden="true">+</span>
                  </summary>
                  <p className="max-w-prose pb-5 text-lg text-ink-2">{answer}</p>
                </details>
              ))}
            </div>
          </section>
        </div>

        <div className="grid content-start gap-10">
          <section aria-labelledby="hours-title">
            <h2 id="hours-title" className="mb-3 text-3xl">أوقات العمل</h2>
            <dl className="grid gap-2 text-lg">
              {groupHours(hours.days).map(({ label, text }) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="font-semibold">{label}</dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
            {hours.note && <p className="mt-2 text-ink-2">{hours.note}</p>}
          </section>

          <section aria-labelledby="place-title">
            <h2 id="place-title" className="mb-3 text-3xl">المكان والتواصل</h2>
            <ul className="grid gap-3 text-lg">
              {contact.address && (
                <li className="flex gap-3">
                  <MapPin size={25} className="mt-1 shrink-0 text-tone-text" />
                  {contact.mapUrl ? <a href={contact.mapUrl} target="_blank" rel="noopener" className="link">{contact.address}</a> : contact.address}
                </li>
              )}
              {contact.whatsapp && (
                <li className="flex gap-3">
                  <WhatsappLogo size={25} className="mt-1 shrink-0 text-tone-text" />
                  <a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener" className="link" dir="ltr">+{contact.whatsapp}</a>
                </li>
              )}
              {contact.phone && (
                <li className="flex gap-3">
                  <Phone size={25} className="mt-1 shrink-0 text-tone-text" />
                  <a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`} className="link" dir="ltr">{contact.phone}</a>
                </li>
              )}
            </ul>
          </section>

          {ordering.allowDelivery && zones.length > 0 && (
            <section aria-labelledby="zones-title">
              <h2 id="zones-title" className="mb-3 text-3xl">نوصل إلى</h2>
              <table className="w-full text-start">
                <thead className="text-sm text-ink-2">
                  <tr>
                    <th scope="col" className="pb-2 text-start font-medium">المنطقة</th>
                    <th scope="col" className="pb-2 text-start font-medium">الرسوم</th>
                    <th scope="col" className="pb-2 text-start font-medium">يصل خلال</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line border-t border-line">
                  {zones.map((zone) => (
                    <tr key={zone.id}>
                      <th scope="row" className="py-2.5 text-start font-semibold">{zone.name}</th>
                      <td>{zone.fee > 0 ? money(zone.fee, general.currency) : 'مجانًا'}</td>
                      <td>{zone.etaMinutes > 0 ? minutes(zone.etaMinutes) : 'حسب الطلب'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
