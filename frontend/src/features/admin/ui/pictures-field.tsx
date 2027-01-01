'use client';

import { ArrowRight, CircleNotch, ImageSquare, X } from '@phosphor-icons/react/ssr';
import { useId, useState, type DragEvent } from 'react';
import { Picture } from '@/components/picture';
import { toast } from '@/components/ui/toaster';
import { api, messageOf } from '@/lib/api/browser';
import { cx } from '@/lib/cx';
import { isCutout } from '@/lib/image';
import { shrinkPicture } from '@/lib/shrink-picture';

interface Props {
  label: string;
  hint?: string;
  error?: string;
  value: string[];
  onChange: (value: string[]) => void;
  max?: number;
}

async function upload(file: File): Promise<string> {
  const body = new FormData();
  body.append('file', await shrinkPicture(file), file.name);
  return (await api<{ url: string }>('/admin/media', { method: 'POST', body })).url;
}

/** Pictures by click or by drop. The first one is the face of the dish. */
export function PicturesField({ label, hint, error, value, onChange, max = 1 }: Props) {
  const id = useId();
  const [sending, setSending] = useState(0);
  const [isOver, setIsOver] = useState(false);
  const room = max - value.length;

  const add = async (files: File[]) => {
    const chosen = files.filter((file) => file.type.startsWith('image/')).slice(0, max === 1 ? 1 : room);
    if (chosen.length === 0) return;
    setSending(chosen.length);
    const results = await Promise.allSettled(chosen.map(upload));
    setSending(0);
    const urls = results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []));
    const failure = results.find((result) => result.status === 'rejected');
    if (failure) toast.problem(messageOf(failure.reason));
    if (urls.length > 0) onChange(max === 1 ? urls : [...value, ...urls]);
  };

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setIsOver(false);
    void add([...event.dataTransfer.files]);
  };
  const putFirst = (url: string) => onChange([url, ...value.filter((other) => other !== url)]);

  return (
    <div onDragOver={(event) => { event.preventDefault(); setIsOver(true); }} onDragLeave={() => setIsOver(false)} onDrop={drop}>
      <p className="mb-1.5 text-sm font-semibold">{label}</p>
      <ul className="flex flex-wrap gap-3">
        {value.map((url, i) => (
          <li key={url} className="group relative size-28 overflow-hidden rounded-2xl bg-sunken">
            <Picture src={url} alt={`صورة ${i + 1}`} sizes="7rem" className={cx('size-full', isCutout(url) ? 'object-contain p-2' : 'object-cover')} />
            <button type="button" aria-label={`احذف الصورة ${i + 1}`} onClick={() => onChange(value.filter((other) => other !== url))} className="absolute end-1.5 top-1.5 grid size-8 place-items-center rounded-full bg-ink/80 text-wall transition hover:bg-bad">
              <X size={15} weight="bold" />
            </button>
            {max > 1 && (i === 0 ? (
              <span className="absolute inset-x-0 bottom-0 bg-ink/80 py-0.5 text-center text-xs font-semibold text-wall">الرئيسية</span>
            ) : (
              <button type="button" onClick={() => putFirst(url)} className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-ink/80 py-0.5 text-xs font-semibold text-wall opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100">
                <ArrowRight size={12} weight="bold" />
                اجعلها الأولى
              </button>
            ))}
          </li>
        ))}
        {(room > 0 || max === 1) && (
          <li>
            <input id={id} type="file" accept="image/*" multiple={max > 1} disabled={sending > 0} className="peer sr-only" onChange={(event) => { void add([...(event.target.files ?? [])]); event.target.value = ''; }} />
            <label
              htmlFor={id}
              className={cx(
                'grid size-28 place-content-center justify-items-center gap-1.5 rounded-2xl border-2 border-dashed text-center text-sm font-semibold transition peer-focus-visible:outline-3 peer-focus-visible:outline-secondary-text hover:border-ink',
                isOver ? 'border-tone bg-tone-soft' : 'border-line-strong',
              )}
            >
              {sending > 0 ? <CircleNotch size={26} className="animate-spin" /> : <ImageSquare size={26} />}
              {sending > 0 ? 'نرفع…' : max === 1 && value.length > 0 ? 'استبدلها' : 'أضف صورة'}
            </label>
          </li>
        )}
      </ul>
      {(error ?? hint) && <p className={cx('mt-2 text-sm', error ? 'font-medium text-bad' : 'text-ink-2')}>{error ?? hint}</p>}
    </div>
  );
}
