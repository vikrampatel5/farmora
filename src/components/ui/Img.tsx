import { clsx } from 'clsx';
import { useState, type ImgHTMLAttributes } from 'react';
import { responsiveImage } from '@/lib/images';

/** Responsive, lazily loaded image with a soft placeholder while it loads. */
export function Img({
  src,
  alt,
  sizes = '(min-width: 1024px) 25vw, 50vw',
  maxWidth = 1280,
  priority,
  className,
  ...rest
}: { src: string; alt: string; sizes?: string; maxWidth?: number; priority?: boolean } & Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  'src'
>) {
  const [loaded, setLoaded] = useState(false);
  const r = responsiveImage(src, maxWidth);
  return (
    <img
      src={r.src}
      srcSet={r.srcSet}
      sizes={r.srcSet ? sizes : undefined}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      fetchPriority={priority ? 'high' : undefined}
      onLoad={() => setLoaded(true)}
      className={clsx(
        'bg-cream transition-opacity duration-500',
        loaded || priority ? 'opacity-100' : 'opacity-0',
        className,
      )}
      {...rest}
    />
  );
}
