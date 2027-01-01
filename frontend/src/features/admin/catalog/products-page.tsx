'use client';

import { ArrowSquareOut, DotsThreeVertical, ListChecks, Package, PencilSimple, Plus, Star, Trash } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { useState } from 'react';
import { Picture } from '@/components/picture';
import { ButtonLink } from '@/components/ui/button';
import { api } from '@/lib/api/browser';
import { cx } from '@/lib/cx';
import { number } from '@/lib/format';
import { isCutout } from '@/lib/image';
import { useRead, useSend } from '../data';
import { StockSheet } from '../movements/stock-sheet';
import { useCan, useFormats } from '../session';
import type { AdminCategory, Page, ProductRow } from '../types';
import { Badge } from '../ui/badge';
import { FilterBar } from '../ui/filter-bar';
import { FilterSelect } from '../ui/filter-select';
import { Loaded, Nothing } from '../ui/loaded';
import { PageTitle } from '../ui/page-title';
import { PopupMenu } from '../ui/popup-menu';
import { QuickSwitch } from '../ui/quick-switch';
import { Pager, Table, type Column } from '../ui/table';
import { useFilters } from '../ui/use-filters';
import { useRemoveProduct } from './use-remove-product';

const STATES = { available: 'متوفر', sold_out: 'نفد', low_stock: 'كميته قليلة', hidden: 'مخفي' };
const PAGE_SIZE = 50;

type Switches = Partial<Pick<ProductRow, 'isPublished' | 'availability' | 'isFeatured'>>;

/** The whole menu on one page. What changes many times a day is one tap away from every row. */
export function ProductsPage() {
  const { money } = useFormats();
  const mayEdit = useCan('catalog.manage');
  const { values, page, isFiltered, change, goTo } = useFilters('q', 'categoryId', 'state');
  const products = useRead<Page<ProductRow>>('/products', { ...values, page, pageSize: PAGE_SIZE });
  const categories = useRead<AdminCategory[]>('/categories');
  const [counting, setCounting] = useState<ProductRow | null>(null);
  const flip = useSend(({ id, ...patch }: Switches & { id: string }) => api(`/admin/products/${id}`, { method: 'PATCH', body: patch }));

  const columns: Column<ProductRow>[] = [
    { head: 'الصنف', onPhone: 'main', cell: (product) => <Dish product={product} /> },
    { head: 'القسم', onPhone: 'hidden', cell: (product) => <span className="whitespace-nowrap text-ink-2">{product.categoryName}</span> },
    { head: 'السعر', onPhone: 'side', isNumber: true, cell: (product) => <span className="font-semibold whitespace-nowrap">{money(product.price)}</span> },
    {
      head: 'الكمية',
      onPhone: 'hidden',
      isNumber: true,
      isActive: true,
      cell: (product) =>
        product.trackStock ? (
          <button type="button" onClick={() => setCounting(product)} aria-label={`كمية ${product.name}: ${product.stockQty}. سجّل حركة`} className="-mx-2 min-h-9 rounded-lg px-2 font-semibold hover:bg-sunken">
            {product.stockQty <= product.lowStockAt ? <Badge mood={product.stockQty === 0 ? 'bad' : 'warn'} icon={Package}>{number(product.stockQty)}</Badge> : number(product.stockQty)}
          </button>
        ) : (
          <span className="text-ink-3">لا تُعدّ</span>
        ),
    },
    {
      head: 'متوفر',
      onPhone: 'main',
      isActive: true,
      cell: (product) => (
        <span className="flex items-center gap-2.5 max-md:mt-2">
          <QuickSwitch
            label={`${product.name} متوفر`}
            isOn={product.availability === 'available'}
            onFlip={(isOn) => flip.mutateAsync({ id: product.id, availability: isOn ? 'available' : 'sold_out' })}
          />
          <span className="text-sm text-ink-2 md:hidden">
            {product.availability === 'available' ? 'متوفر' : 'نفد'}
            {product.trackStock && <span className={cx(product.stockQty <= product.lowStockAt && 'font-semibold text-warn')}>، الكمية {number(product.stockQty)}</span>}
          </span>
        </span>
      ),
    },
    {
      head: 'ظاهر',
      onPhone: 'hidden',
      isActive: true,
      cell: (product) => <QuickSwitch label={`${product.name} ظاهر في الموقع`} isOn={product.isPublished} onFlip={(isPublished) => flip.mutateAsync({ id: product.id, isPublished })} />,
    },
    { head: 'خيارات', onPhone: 'side', isActive: true, className: 'md:w-16', cell: (product) => <RowMenu product={product} onCount={() => setCounting(product)} /> },
  ];

  return (
    <>
      <PageTitle title="الأصناف">
        {mayEdit && (
          <ButtonLink href="/admin/products/new">
            <Plus size={19} weight="bold" />
            أضف صنفًا
          </ButtonLink>
        )}
      </PageTitle>
      <FilterBar search={{ label: 'اسم الصنف أو وصفه', value: values.q, onChange: (q) => change({ q }) }} active={[values.categoryId, values.state].filter(Boolean).length}>
        <FilterSelect label="كل الأقسام" value={values.categoryId} onChange={(categoryId) => change({ categoryId })}>
          {categories.data?.map(({ id, name, productCount }) => <option key={id} value={id}>{name} ({number(productCount)})</option>)}
        </FilterSelect>
        <FilterSelect label="كل الأحوال" value={values.state} onChange={(state) => change({ state })}>
          {Object.entries(STATES).map(([state, label]) => <option key={state} value={state}>{label}</option>)}
        </FilterSelect>
      </FilterBar>
      <div className="panel overflow-hidden">
        <Loaded query={products}>
          {(data) =>
            data.total === 0 ? (
              <Nothing title={isFiltered ? 'لا يوجد صنف بهذه المواصفات' : 'القائمة فارغة'}>
                {isFiltered ? (
                  <button type="button" onClick={() => change({ q: '', categoryId: '', state: '' })} className="link min-h-11 font-semibold text-ink">امسح التصفية</button>
                ) : (
                  mayEdit && <p>أضف أول صنف، ويظهر في الموقع بمجرد أن تحفظه.</p>
                )}
              </Nothing>
            ) : (
              <>
                <Table label="الأصناف" columns={columns} rows={data.rows} keyOf={({ id }) => id} hrefOf={mayEdit ? ({ id }) => `/admin/products/${id}` : undefined} isStale={products.isPlaceholderData} />
                <Pager page={data} onGo={goTo} />
              </>
            )
          }
        </Loaded>
      </div>
      <StockSheet isOpen={counting !== null} product={counting} onClose={() => setCounting(null)} />
    </>
  );
}

function Dish({ product }: { product: ProductRow }) {
  const [picture] = product.images;
  const isDim = !product.isPublished || product.availability === 'sold_out';
  return (
    <span className="flex items-center gap-3.5">
      <span className={cx('size-13 shrink-0 overflow-hidden rounded-t-full rounded-b-md bg-sunken', isDim && 'opacity-55')}>
        {picture && <Picture src={picture} alt="" sizes="4rem" className={cx('size-full', isCutout(picture) ? 'object-contain pt-1' : 'object-cover')} />}
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-2 text-base font-semibold">
          {product.name}
          {product.isFeatured && <Star size={15} weight="fill" className="text-accent-text" aria-label="مميز" />}
          {!product.isPublished && <Badge mood="quiet">مخفي</Badge>}
        </span>
        <span className="text-sm text-ink-2 md:hidden">{product.categoryName}</span>
      </span>
    </span>
  );
}

function RowMenu({ product, onCount }: { product: ProductRow; onCount: () => void }) {
  const mayEdit = useCan('catalog.manage');
  const mayCount = useCan('stock.manage');
  const maySeeMoves = useCan('movements.view');
  const remove = useRemoveProduct();
  return (
    <PopupMenu label={`خيارات ${product.name}`} trigger={<DotsThreeVertical size={22} weight="bold" />} triggerClassName="-my-1.5">
      {mayEdit && <Link href={`/admin/products/${product.id}`} className="popup-item"><PencilSimple size={20} />عدّل الصنف</Link>}
      {mayCount && product.trackStock && <button type="button" onClick={onCount} className="popup-item"><Package size={20} />سجّل حركة كمية</button>}
      {maySeeMoves && <Link href={`/admin/movements?productId=${product.id}`} className="popup-item"><ListChecks size={20} />جدول حركته</Link>}
      {product.isPublished && <a href={`/menu/${product.slug}`} target="_blank" rel="noopener" className="popup-item"><ArrowSquareOut size={20} />شاهده في الموقع</a>}
      {mayEdit && <button type="button" onClick={() => void remove(product)} className="popup-item border-t border-line text-bad"><Trash size={20} />احذف الصنف</button>}
    </PopupMenu>
  );
}
