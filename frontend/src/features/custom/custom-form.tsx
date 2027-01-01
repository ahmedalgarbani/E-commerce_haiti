'use client';

import { Plus } from '@phosphor-icons/react/ssr';
import { useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { TextArea, TextField } from '@/components/ui/field';
import { Stepper } from '@/components/ui/stepper';
import { useShop } from '@/features/shop/shop-context';
import { flyToTray } from '@/features/tray/fly';
import { useTray } from '@/features/tray/tray-store';
import { cx } from '@/lib/cx';
import { uuid } from '@/lib/uuid';
import { addTo, MOST_INGREDIENTS, PANTRY } from './ingredients';
import { PictureField } from './picture-field';
import { Pot } from './pot';

const SHORTEST_DESCRIPTION = 10;

/** A dish that is not on the menu, described the way one would say it out loud. */
export function CustomForm({ startingName }: { startingName: string }) {
  const { currency } = useShop().general;
  const { add, open } = useTray();
  const [title, setTitle] = useState(startingName);
  const [servings, setServings] = useState(4);
  const [pot, setPot] = useState<string[]>([]);
  const [typed, setTyped] = useState('');
  const [details, setDetails] = useState('');
  const [budget, setBudget] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ title?: string; pot?: string }>({});
  const titleInput = useRef<HTMLInputElement>(null);
  const typedInput = useRef<HTMLInputElement>(null);

  const drop = (text: string) => {
    setPot((current) => addTo(current, text));
    setErrors((current) => ({ ...current, pot: undefined }));
  };
  const remove = (name: string) => setPot((current) => current.filter((other) => other !== name));
  const dropTyped = () => {
    drop(typed);
    setTyped('');
    typedInput.current?.focus();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const ingredients = addTo(pot, typed);
    const found = {
      title: title.trim().length < 2 ? 'سمِّ الطبق، ولو باسم من عندك' : undefined,
      pot: ingredients.length === 0 && details.trim().length < SHORTEST_DESCRIPTION ? 'ضع مكونًا واحدًا على الأقل، أو صف الطبق في الأسفل' : undefined,
    };
    setErrors(found);
    if (found.title) return titleInput.current?.focus();
    if (found.pot) return typedInput.current?.focus();

    add({
      kind: 'custom',
      key: uuid(),
      title: title.trim(),
      quantity: 1,
      ingredients,
      details: details.trim(),
      servings,
      budget: Number(budget) > 0 ? Number(budget) : null,
      image,
    });
    flyToTray(document.querySelector('[data-dish="pot"] img'), '/art/cut-pot/640.webp');
    setTitle('');
    setPot([]);
    setTyped('');
    setDetails('');
    setBudget('');
    setImage(null);
    setTimeout(open, 900);
  };

  return (
    <form onSubmit={submit} noValidate className="shell grid grid-cols-1 gap-x-16 gap-y-9 lg:grid-cols-2">
      <div className="lg:col-start-1">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-5 font-display text-3xl font-semibold md:text-4xl">
          <label htmlFor="custom-title">أشتي</label>
          <input
            ref={titleInput}
            id="custom-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={80}
            autoComplete="off"
            placeholder="مثلًا: كبسة ربيان"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'custom-title-error' : undefined}
            className="min-w-0 flex-1 basis-56 border-b-3 border-dashed border-line-strong bg-transparent pb-1 text-tone-text outline-none placeholder:font-normal placeholder:text-ink-3 focus:border-solid focus:border-tone aria-invalid:border-bad"
          />
          <span className="flex items-center gap-4">
            يكفي
            <Stepper value={servings} onChange={setServings} max={500} label="عدد الأشخاص" />
          </span>
        </div>
        {errors.title && <p id="custom-title-error" role="alert" className="mt-2 font-medium text-bad">{errors.title}</p>}
      </div>

      <div className="lg:col-start-2 lg:row-span-3 lg:row-start-1">
        <div className="lg:sticky lg:top-28">
          <Pot ingredients={pot} onRemove={remove} />
        </div>
      </div>

      <section className="min-w-0" aria-labelledby="pot-title">
        <h2 id="pot-title" className="text-3xl">إيش نحط في القدر؟</h2>
        <div className="mt-4 flex gap-2">
          <input
            ref={typedInput}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' || !typed.trim()) return;
              event.preventDefault();
              dropTyped();
            }}
            aria-label="اكتب مكونًا أو أكثر"
            aria-describedby={errors.pot ? 'custom-pot-error' : undefined}
            enterKeyHint="done"
            placeholder="اكتب: رز، بصل وثوم"
            className="h-13 min-w-0 flex-1 rounded-2xl bg-raised px-5 text-lg shadow-float outline-none placeholder:text-ink-3 focus:ring-3 focus:ring-tone"
          />
          <Button onClick={dropTyped} disabled={!typed.trim() || pot.length >= MOST_INGREDIENTS} className="h-13">
            <Plus size={20} weight="bold" />
            ضعها
          </Button>
        </div>
        {errors.pot && <p id="custom-pot-error" role="alert" className="mt-2 font-medium text-bad">{errors.pot}</p>}
        <div className="mt-5 grid gap-4">
          {PANTRY.map(({ shelf, glass, names }) => (
            <fieldset key={shelf} data-tone={glass}>
              <legend className="mb-2 text-sm font-semibold text-ink-2">{shelf}</legend>
              <div className="flex flex-wrap gap-2">
                {names.map((name) => {
                  const isIn = pot.includes(name);
                  return (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={isIn}
                      onClick={() => (isIn ? remove(name) : drop(name))}
                      className={cx('min-h-10 rounded-full px-4 font-medium transition active:scale-90', isIn ? 'bg-tone text-on-tone' : 'bg-tone-soft text-tone-text hover:brightness-95 dark:hover:brightness-125')}
                    >
                      {name}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>
      </section>

      <section className="grid min-w-0 gap-5" aria-label="تفاصيل الطبق">
        <TextArea
          label="كيف تحبه؟"
          isOptional={pot.length > 0}
          rows={4}
          maxLength={800}
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          placeholder="مثال: الرز مبهّر مثل حق الوالدة، والربيان كبير، وبدون فلفل لأن معنا أطفال"
        />
        <TextField
          label="ميزانيتك تقريبًا"
          isOptional
          hint="تساعدنا نقترح عليك الكمية والمكونات المناسبة"
          inputMode="numeric"
          value={budget}
          onChange={(event) => setBudget(event.target.value.replace(/[^\d]/g, '').slice(0, 9))}
          placeholder={`بالـ${currency.symbol}`}
          wrapperClassName="max-w-64"
        />
        <PictureField value={image} onChange={setImage} />
        <div>
          <Button type="submit" size="lg" className="w-full sm:w-auto">أضف الطبق إلى سفرتك</Button>
          <p className="mt-3 text-ink-2">السعر والموعد نرسلهما لك في الواتساب بعد قراءة الطلب، ولا نبدأ إلا بموافقتك.</p>
        </div>
      </section>
    </form>
  );
}
