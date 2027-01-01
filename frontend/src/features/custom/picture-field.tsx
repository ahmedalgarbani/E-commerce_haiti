'use client';

import { Camera, CircleNotch, X } from '@phosphor-icons/react/ssr';
import { useId, useState } from 'react';
import { Picture } from '@/components/picture';
import { IconButton } from '@/components/ui/button';
import { toast } from '@/components/ui/toaster';
import { api, messageOf } from '@/lib/api/browser';
import { shrinkPicture } from '@/lib/shrink-picture';

/** "Something like this one": a photo says more than a paragraph. */
export function PictureField({ value, onChange }: { value: string | null; onChange: (url: string | null) => void }) {
  const id = useId();
  const [isSending, setIsSending] = useState(false);

  const send = async (file: File) => {
    setIsSending(true);
    try {
      const body = new FormData();
      body.append('file', await shrinkPicture(file), file.name);
      const { url } = await api<{ url: string }>('/custom-dish/picture', { method: 'POST', body });
      onChange(url);
    } catch (error) {
      toast.problem(messageOf(error));
    } finally {
      setIsSending(false);
    }
  };

  if (value) {
    return (
      <div className="relative w-fit">
        <Picture src={value} alt="صورة الطبق التي أرفقتها" sizes="9rem" className="size-28 rounded-2xl object-cover" />
        <IconButton aria-label="احذف الصورة" onClick={() => onChange(null)} className="absolute -end-3 -top-3 size-9 bg-raised shadow-float">
          <X size={16} weight="bold" />
        </IconButton>
      </div>
    );
  }
  return (
    <div>
      <input
        id={id}
        type="file"
        accept="image/*"
        disabled={isSending}
        className="peer sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void send(file);
        }}
      />
      <label htmlFor={id} className="flex min-h-14 w-fit items-center gap-3 rounded-2xl border-2 border-dashed border-line-strong px-5 font-semibold transition peer-focus-visible:outline-3 peer-focus-visible:outline-secondary-text hover:border-ink">
        {isSending ? <CircleNotch size={24} className="animate-spin" /> : <Camera size={24} />}
        {isSending ? 'نرفع الصورة…' : 'عندك صورة له؟ أرفقها'}
      </label>
    </div>
  );
}
