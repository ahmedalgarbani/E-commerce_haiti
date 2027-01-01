import { pictureSizes } from '@/lib/image';

interface Props {
  src: string;
  /** Leave empty when the words beside the picture already say what it is. */
  alt: string;
  /** How wide it is drawn, in CSS terms, so the browser can choose a file. */
  sizes: string;
  className?: string;
  /** For the one or two pictures at the top of a page. */
  isUrgent?: boolean;
}

export function Picture({ src, alt, sizes, className, isUrgent = false }: Props) {
  const srcSet = pictureSizes(src);
  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      className={className}
      loading={isUrgent ? 'eager' : 'lazy'}
      fetchPriority={isUrgent ? 'high' : 'auto'}
      decoding="async"
      draggable={false}
    />
  );
}
