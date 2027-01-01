import { ArrowLeft } from '@phosphor-icons/react/ssr';
import Form from 'next/form';
import Link from 'next/link';
import { Picture } from '@/components/picture';

const IDEAS = ['كبسة ربيان', 'كيكة بدون سكر', 'مقلوبة', 'حنيذ', 'تورتة تمر'];

/** Starts the custom dish from wherever the visitor already is: with its name. */
export function YourDish() {
  return (
    <section className="shell mt-24 md:mt-36" aria-labelledby="your-dish-title" data-tone="accent">
      <div className="grid items-center gap-8 md:grid-cols-[1fr_1.15fr] md:gap-14">
        <Picture src="/samples/cut-your-dish/1200.webp" alt="" sizes="(min-width: 48rem) 34rem, 80vw" className="mx-auto w-4/5 max-w-md md:w-full" />
        <div>
          <h2 id="your-dish-title" className="text-4xl leading-tight md:text-[3.4rem]">ما لقيت طبقك؟ اطلب على كيفك</h2>
          <p className="mt-4 max-w-lg text-lg text-ink-2">اكتب اسمه ومكوناته وكم شخص يأكل منه. نقرأ طلبك ونرد عليك بالسعر في الواتساب.</p>
          <Form action="/custom" className="mt-7 flex max-w-xl items-center gap-2 rounded-3xl bg-raised p-2 shadow-float focus-within:ring-3 focus-within:ring-accent">
            <label className="min-w-0 flex-1">
              <span className="sr-only">اسم الطبق</span>
              <input name="dish" maxLength={80} placeholder="إيش في بالك؟" className="h-13 w-full bg-transparent px-4 text-lg outline-none placeholder:text-ink-3" />
            </label>
            <button type="submit" aria-label="ابدأ الطلب" className="grid size-13 shrink-0 place-items-center rounded-2xl bg-tone text-on-tone transition hover:brightness-105 active:scale-95">
              <ArrowLeft size={24} weight="bold" />
            </button>
          </Form>
          <ul className="mt-5 flex flex-wrap items-center gap-2">
            <li className="text-ink-2">مثلًا:</li>
            {IDEAS.map((idea) => (
              <li key={idea}>
                <Link href={{ pathname: '/custom', query: { dish: idea } }} className="inline-flex min-h-10 items-center rounded-full bg-tone-soft px-4 font-medium text-tone-text transition hover:bg-tone hover:text-on-tone">
                  {idea}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
