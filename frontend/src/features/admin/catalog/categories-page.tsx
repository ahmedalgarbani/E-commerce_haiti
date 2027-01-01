'use client';

import { ArrowsDownUp, DotsThreeVertical, ForkKnife, PencilSimple, Plus, Star, Trash } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { useState } from 'react';
import { Picture } from '@/components/picture';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api/browser';
import { cx } from '@/lib/cx';
import { ITEMS, plural } from '@/lib/format';
import { isCutout } from '@/lib/image';
import { toneAt } from '@/lib/tones';
import { useRead, useSend } from '../data';
import type { AdminCategory, Page, ProductRow } from '../types';
import { ArrangeSheet } from '../ui/arrange-sheet';
import { Badge } from '../ui/badge';
import { askFirst } from '../ui/confirm';
import { Loaded, Nothing } from '../ui/loaded';
import { PageTitle } from '../ui/page-title';
import { PopupMenu } from '../ui/popup-menu';
import { CategorySheet, COURSES } from './category-sheet';

type Open = { kind: 'edit'; category: AdminCategory | null } | { kind: 'arrange' } | { kind: 'arrange-inside'; category: AdminCategory } | null;

const arrange = (what: 'categories' | 'products') => (ids: string[]) => api(`/admin/${what}/order`, { method: 'PUT', body: { ids } });

/** The floors of the menu, top to bottom, in the order customers walk through them. */
export function CategoriesPage() {
  const categories = useRead<AdminCategory[]>('/categories');
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);
  const remove = useSend(({ id }: AdminCategory) => api(`/admin/categories/${id}`, { method: 'DELETE' }), { done: (_, { name }) => `حُذف قسم «${name}»` });

  const askToRemove = async (category: AdminCategory) => {
    if (await askFirst({ title: `حذف قسم ${category.name}؟`, text: 'القسم فارغ، فلن يتأثر أي صنف.', action: 'احذفه' })) remove.mutate(category);
  };

  return (
    <>
      <PageTitle title="الأقسام">
        {categories.data && categories.data.length > 1 && (
          <Button look="outline" onClick={() => setOpen({ kind: 'arrange' })}>
            <ArrowsDownUp size={19} weight="bold" />
            رتّبها
          </Button>
        )}
        <Button onClick={() => setOpen({ kind: 'edit', category: null })}>
          <Plus size={19} weight="bold" />
          أضف قسمًا
        </Button>
      </PageTitle>
      <div className="panel overflow-hidden">
        <Loaded query={categories}>
          {(list) =>
            list.length === 0 ? (
              <Nothing title="لا أقسام بعد"><p>الأقسام هي طوابق قائمتك: شعبيات، حلويات، مشروبات. أضف أولها ثم أضف أصنافه.</p></Nothing>
            ) : (
              <ul>
                {list.map((category, index) => (
                  <li key={category.id} data-tone={toneAt(index)} className="relative flex items-center gap-4 border-line px-4 py-3.5 not-first:border-t hover:bg-sunken/55 md:px-5">
                    <span className="size-15 shrink-0 overflow-hidden rounded-t-full rounded-b-md bg-tone-soft">
                      {category.image && <Picture src={category.image} alt="" sizes="4rem" className={cx('size-full', isCutout(category.image) ? 'object-contain pt-1.5' : 'object-cover')} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <button type="button" onClick={() => setOpen({ kind: 'edit', category })} className="flex items-center gap-2 text-start font-display text-xl font-semibold after:absolute after:inset-0 after:content-['']">
                        {category.name}
                        {category.isHighlighted && <Star size={16} weight="fill" className="text-accent-text" aria-label="بارز في الواجهة" />}
                      </button>
                      <p className="text-sm text-ink-2">
                        {COURSES[category.course]}، {category.productCount > 0 ? plural(category.productCount, ITEMS) : 'بلا أصناف'}
                      </p>
                    </div>
                    {!category.isPublished && <Badge mood="quiet">مخفي</Badge>}
                    <div className="relative z-1">
                      <PopupMenu label={`خيارات ${category.name}`} trigger={<DotsThreeVertical size={22} weight="bold" />}>
                        <button type="button" onClick={() => setOpen({ kind: 'edit', category })} className="popup-item"><PencilSimple size={20} />عدّل القسم</button>
                        <Link href={`/admin/products?categoryId=${category.id}`} className="popup-item"><ForkKnife size={20} />أصنافه</Link>
                        <Link href={`/admin/products/new?categoryId=${category.id}`} className="popup-item"><Plus size={20} />أضف صنفًا فيه</Link>
                        {category.productCount > 1 && <button type="button" onClick={() => setOpen({ kind: 'arrange-inside', category })} className="popup-item"><ArrowsDownUp size={20} />رتّب أصنافه</button>}
                        {category.productCount === 0 && <button type="button" onClick={() => void askToRemove(category)} className="popup-item border-t border-line text-bad"><Trash size={20} />احذف القسم</button>}
                      </PopupMenu>
                    </div>
                  </li>
                ))}
              </ul>
            )
          }
        </Loaded>
      </div>
      <CategorySheet isOpen={open?.kind === 'edit'} category={open?.kind === 'edit' ? open.category : null} onClose={close} />
      <ArrangeSheet
        isOpen={open?.kind === 'arrange'}
        title="ترتيب الأقسام"
        things={(categories.data ?? []).map(({ id, name }) => ({ id, label: name }))}
        save={arrange('categories')}
        onClose={close}
      />
      {open?.kind === 'arrange-inside' && <ArrangeInside category={open.category} onClose={close} />}
    </>
  );
}

function ArrangeInside({ category, onClose }: { category: AdminCategory; onClose: () => void }) {
  const inside = useRead<Page<ProductRow>>('/products', { categoryId: category.id, pageSize: 100 }, { placeholderData: undefined });
  return (
    <ArrangeSheet
      isOpen={inside.data !== undefined}
      title={`ترتيب ${category.name}`}
      things={(inside.data?.rows ?? []).map(({ id, name }) => ({ id, label: name }))}
      save={arrange('products')}
      onClose={onClose}
    />
  );
}
