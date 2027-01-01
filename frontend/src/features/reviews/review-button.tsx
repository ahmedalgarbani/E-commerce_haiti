'use client';

import { PencilSimpleLine } from '@phosphor-icons/react/ssr';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { TextArea } from '@/components/ui/field';
import { Sheet } from '@/components/ui/sheet';
import { toast } from '@/components/ui/toaster';
import { AuthForm } from '@/features/account/auth-form';
import { useShop } from '@/features/shop/shop-context';
import { api, messageOf } from '@/lib/api/browser';
import type { Account } from '@/lib/api/types';
import { RatingInput } from './rating-input';

type Writer = Pick<Account, 'id' | 'kind' | 'name'>;

interface Draft {
  rating: number;
  comment: string;
}

interface Props {
  productId: string;
  productName: string;
}

/** Ordering never needs an account; only a review does, so the sign-in lives in here. */
export function ReviewButton({ productId, productName }: Props) {
  // A finished order links here with its token, which marks the review as a real purchase.
  const orderToken = useSearchParams().get('rate');
  const [isOpen, setIsOpen] = useState(false);
  const [writer, setWriter] = useState<Writer | null>();
  const [draft, setDraft] = useState<Draft>({ rating: 0, comment: '' });

  const greet = useCallback(
    async (user: Writer | null) => {
      if (user?.kind === 'customer') {
        const { review } = await api<{ review: Draft | null }>(`/products/${productId}/reviews/mine`);
        if (review) setDraft({ rating: review.rating, comment: review.comment });
      }
      setWriter(user);
    },
    [productId],
  );

  const open = useCallback(async () => {
    setIsOpen(true);
    try {
      const { user } = await api<{ user: Writer | null }>('/auth/me');
      await greet(user);
    } catch (error) {
      toast.problem(messageOf(error));
      setIsOpen(false);
    }
  }, [greet]);

  useEffect(() => {
    if (!orderToken) return;
    const timer = setTimeout(open, 500);
    return () => clearTimeout(timer);
  }, [orderToken, open]);

  const signOut = async () => {
    await api('/auth/logout', { method: 'POST' });
    setDraft({ rating: 0, comment: '' });
    setWriter(null);
  };

  return (
    <>
      <Button look="soft" onClick={open}>
        <PencilSimpleLine size={20} weight="bold" />
        قيّم الصنف
      </Button>
      <Sheet isOpen={isOpen} onClose={() => setIsOpen(false)} title={writer ? `كيف كانت ${productName}؟` : 'رأيك يهمنا'}>
        <div className="min-h-80 overflow-y-auto px-5 pb-6">
          {writer === null && (
            <>
              <p className="mb-5 text-ink-2">الطلب ما يحتاج حساب، لكن التقييم يحتاجه حتى نعرف أن الرأي من شخص حقيقي.</p>
              <AuthForm onDone={greet} />
            </>
          )}
          {writer?.kind === 'staff' && <p className="py-8 text-center text-lg">أنت داخل بحساب الإدارة، والتقييم للعملاء فقط.</p>}
          {writer?.kind === 'customer' && (
            <>
              <ReviewForm productId={productId} orderToken={orderToken} draft={draft} onChange={setDraft} onDone={() => setIsOpen(false)} />
              <p className="mt-5 text-center text-sm text-ink-2">
                تكتب باسم {writer.name}. <button type="button" className="link" onClick={signOut}>لست أنت؟</button>
              </p>
            </>
          )}
        </div>
      </Sheet>
    </>
  );
}

interface FormProps {
  productId: string;
  orderToken: string | null;
  draft: Draft;
  onChange: (draft: Draft) => void;
  onDone: () => void;
}

function ReviewForm({ productId, orderToken, draft, onChange, onDone }: FormProps) {
  const router = useRouter();
  const { autoPublish } = useShop().reviews;
  const [isSending, setIsSending] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSending(true);
    try {
      await api('/reviews', { method: 'POST', body: { productId, orderToken, ...draft } });
      toast.done(autoPublish ? 'شكرًا، نُشر تقييمك' : 'شكرًا، يظهر تقييمك بعد مراجعته');
      onDone();
      router.refresh();
    } catch (error) {
      toast.problem(messageOf(error));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-5">
      <RatingInput value={draft.rating} onChange={(rating) => onChange({ ...draft, rating })} />
      <TextArea
        label="إيش تقول لمن يفكر يطلبه؟"
        isOptional
        rows={3}
        maxLength={600}
        value={draft.comment}
        onChange={(event) => onChange({ ...draft, comment: event.target.value })}
      />
      <Button type="submit" size="lg" disabled={draft.rating === 0 || isSending}>انشر التقييم</Button>
    </form>
  );
}
