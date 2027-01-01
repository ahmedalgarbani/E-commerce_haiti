'use client';

import { ArrowSquareOut, DotsThreeVertical, ListChecks, Trash } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRead } from '../data';
import { useCan } from '../session';
import type { AdminCategory, ProductDetail } from '../types';
import { Loaded, Nothing, RowsSkeleton } from '../ui/loaded';
import { PageTitle } from '../ui/page-title';
import { PopupMenu } from '../ui/popup-menu';
import { ButtonLink } from '@/components/ui/button';
import { ProductForm } from './product-form';
import { useRemoveProduct } from './use-remove-product';

const BACK = { href: '/admin/products', label: 'الأصناف' };
const SKELETON = <div className="panel"><RowsSkeleton /></div>;

export function ProductPage({ id }: { id: string }) {
  const product = useRead<ProductDetail>(`/products/${id}`, undefined, { placeholderData: undefined });
  const categories = useRead<AdminCategory[]>('/categories');
  return (
    <Loaded query={product} skeleton={SKELETON}>
      {(found) => (
        <>
          <PageTitle title={found.name} back={BACK}>
            <Actions product={found} />
          </PageTitle>
          <Loaded query={categories} skeleton={SKELETON}>
            {(list) => <ProductForm key={found.id} product={found} categories={list} />}
          </Loaded>
        </>
      )}
    </Loaded>
  );
}

export function NewProductPage({ startIn }: { startIn?: string }) {
  const categories = useRead<AdminCategory[]>('/categories');
  return (
    <>
      <PageTitle title="صنف جديد" back={BACK} />
      <Loaded query={categories} skeleton={SKELETON}>
        {(list) =>
          list.length > 0 ? (
            <ProductForm product={null} categories={list} startIn={startIn} />
          ) : (
            <div className="panel">
              <Nothing title="ابدأ بقسم">
                <p>كل صنف يسكن في قسم من أقسام القائمة. أضف قسمًا واحدًا على الأقل ثم عد إلى هنا.</p>
                <ButtonLink href="/admin/categories">إلى الأقسام</ButtonLink>
              </Nothing>
            </div>
          )
        }
      </Loaded>
    </>
  );
}

function Actions({ product }: { product: ProductDetail }) {
  const router = useRouter();
  const maySeeMoves = useCan('movements.view');
  const remove = useRemoveProduct(() => router.replace(BACK.href));
  return (
    <>
      {product.isPublished && (
        <a href={`/menu/${product.slug}`} target="_blank" rel="noopener" className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-raised px-5 font-semibold transition hover:bg-sunken">
          <ArrowSquareOut size={20} />
          شاهده في الموقع
        </a>
      )}
      <PopupMenu label={`خيارات ${product.name}`} trigger={<DotsThreeVertical size={22} weight="bold" />} triggerClassName="bg-raised">
        {maySeeMoves && <Link href={`/admin/movements?productId=${product.id}`} className="popup-item"><ListChecks size={20} />جدول حركته</Link>}
        <button type="button" onClick={() => void remove(product)} className="popup-item text-bad"><Trash size={20} />احذف الصنف</button>
      </PopupMenu>
    </>
  );
}
