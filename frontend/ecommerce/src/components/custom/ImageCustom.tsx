'use client';

import { cn } from '@/lib/utils';
import { IMAGE } from '@/utils/constants/path';
import Image, { type ImageProps, type StaticImageData } from 'next/image';
import { Ref, useState } from 'react';

export interface ImageCustomProps extends Omit<ImageProps, 'src'> {
  src?: ImageProps['src'] | null;
  fallbackSrc?: string | StaticImageData;
  ref?: Ref<HTMLImageElement>;
}

/** So ảnh theo đường dẫn: ảnh import tĩnh truyền từ Server Component là object mới sau mỗi lần server render lại. */
const srcKey = (src: ImageProps['src']): string => {
  if (typeof src === 'string') return src;
  return 'default' in src ? src.default.src : src.src;
};

export default function ImageCustom({ src, fallbackSrc = IMAGE.defaultImage, fill, className, alt, onLoad, onError, ...props }: ImageCustomProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const failed = !src || failedSrc === srcKey(src);
  const current = failed ? fallbackSrc : src;
  const loaded = loadedSrc === srcKey(current);

  return (
    <Image
      {...props}
      src={current}
      alt={alt}
      fill={fill}
      className={cn(!loaded && 'animate-pulse bg-muted', fill && 'object-cover', className)}
      onLoad={(e) => {
        setLoadedSrc(srcKey(current));
        onLoad?.(e);
      }}
      onError={(e) => {
        if (src) setFailedSrc(srcKey(src));
        onError?.(e);
      }}
    />
  );
}
