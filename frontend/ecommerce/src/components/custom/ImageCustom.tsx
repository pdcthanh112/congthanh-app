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

export default function ImageCustom({ src, fallbackSrc = IMAGE.defaultImage, fill, className, alt, onLoad, onError, ...props }: ImageCustomProps) {
  const [failedSrc, setFailedSrc] = useState<ImageProps['src'] | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<ImageProps['src'] | null>(null);
  const failed = !src || failedSrc === src;
  const current = failed ? fallbackSrc : src;
  const loaded = loadedSrc === current;

  return (
    <Image
      {...props}
      src={current}
      alt={alt}
      fill={fill}
      className={cn(!loaded && 'animate-pulse bg-muted', fill && 'object-cover', className)}
      onLoad={(e) => {
        setLoadedSrc(current);
        onLoad?.(e);
      }}
      onError={(e) => {
        if (src) setFailedSrc(src);
        onError?.(e);
      }}
    />
  );
}
