'use client';

import SearchComponent from '@/components/Search/SearchComponent';
import { cn } from '@/lib/utils';
import useHeroSearchStore from '@/store/useHeroSearchStore';
import { type ReactNode, useEffect, useRef } from 'react';

interface HeroSearchProps {
  className?: string;
  children?: ReactNode;
}

const STICKY_HEADER_OFFSET_PX = 80;

export default function HeroSearch({ className, children }: HeroSearchProps) {
  const ref = useRef<HTMLDivElement>(null);
  const setHeroSearchVisible = useHeroSearchStore((s) => s.setHeroSearchVisible);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setHeroSearchVisible(entry.intersectionRatio >= 1), {
      rootMargin: `-${STICKY_HEADER_OFFSET_PX}px 0px 0px 0px`,
      threshold: 1,
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      setHeroSearchVisible(false);
    };
  }, [setHeroSearchVisible]);

  return (
    <div className={cn('rounded-2xl border bg-background p-4 shadow-lg sm:p-6', className)}>
      <div ref={ref}>
        <SearchComponent variant="hero" />
      </div>
      {children}
    </div>
  );
}
