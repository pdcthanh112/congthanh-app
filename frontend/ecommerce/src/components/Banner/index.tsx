'use client';

import { ImageCustom } from '@/components/custom';
import type { Banner as BannerItem } from '@/graphql/types';
import { Link } from '@/i18n/routing';
import { cn } from '@/lib/utils';
import { ArrowUpRight, Pause, Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useRef, useState } from 'react';

const AUTOPLAY_MS = 5000;

interface BannerProps {
  banners: BannerItem[];
  className?: string;
}

function SlideLink({ href, label, children }: { href: string | null; label: string; children: ReactNode }) {
  if (!href) return <div className="block h-full w-full">{children}</div>;
  if (href.startsWith('/')) {
    return (
      <Link href={href} aria-label={label} className="group block h-full w-full">
        {children}
      </Link>
    );
  }
  return (
    <a href={href} aria-label={label} className="group block h-full w-full" rel="noopener noreferrer">
      {children}
    </a>
  );
}

const slideNumber = (i: number) => String(i + 1).padStart(2, '0');

export default function Banner({ banners, className }: BannerProps) {
  const t = useTranslations('common');
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [stopped, setStopped] = useState(false);
  const paused = hovered || stopped;

  const goTo = (i: number) => {
    const track = trackRef.current;
    if (!track) return;
    const next = (i + banners.length) % banners.length;
    track.scrollTo({ left: next * track.clientWidth, behavior: 'smooth' });
    setIndex(next);
  };

  useEffect(() => {
    if (paused || banners.length <= 1) return;
    const id = setInterval(() => goTo(index + 1), AUTOPLAY_MS);
    return () => clearInterval(id);
  });

  if (banners.length === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t('banner')}
      className={cn('relative w-full overflow-hidden rounded-3xl bg-muted', className)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none]"
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
      >
        {banners.map((b, i) => (
          <div key={b.id} className="relative aspect-[4/3] w-full shrink-0 snap-start sm:aspect-[16/7] lg:aspect-[16/6]">
            <SlideLink href={b.linkUrl} label={b.title}>
              <ImageCustom src={b.imageUrl} alt={b.title} fill priority={i === 0} sizes="(min-width: 1280px) 1280px, 100vw" className="object-cover" />
              {/* Phủ tối phía chữ để tiêu đề trắng đọc được trên mọi ảnh. */}
              <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/25 to-transparent rtl:bg-gradient-to-l" aria-hidden />
              <div className="absolute inset-x-6 top-1/2 max-w-xl -translate-y-1/2 text-white sm:inset-x-12 sm:-translate-y-2/3">
                <p className="text-2xl font-bold leading-tight tracking-tight text-balance drop-shadow sm:text-4xl lg:text-5xl">{b.title}</p>
                {b.linkUrl && (
                  <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black transition group-hover:gap-3">
                    {t('view_detail')}
                    <ArrowUpRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
                  </span>
                )}
              </div>
            </SlideLink>
          </div>
        ))}
      </div>

      {banners.length > 1 && (
        <div className="absolute end-4 bottom-20 hidden items-center gap-4 rounded-2xl bg-black/45 px-5 py-3 text-white backdrop-blur md:flex lg:bottom-24">
          <ol className="flex gap-5">
            {banners.map((b, i) => (
              <li key={b.id}>
                <button
                  type="button"
                  aria-label={t('go_to_slide', { index: i + 1 })}
                  aria-current={i === index}
                  className={cn('flex w-24 flex-col gap-1.5 text-start text-white/60 transition hover:text-white', i === index && 'text-white')}
                  onClick={() => goTo(i)}
                >
                  <span className="h-0.5 w-full overflow-hidden rounded bg-white/30">
                    <span className={cn('block h-full bg-white transition-all', i === index ? 'w-full' : 'w-0')} />
                  </span>
                  <span className="text-xs font-semibold tabular-nums">{slideNumber(i)}</span>
                  <span className="truncate text-sm font-medium">{b.title}</span>
                </button>
              </li>
            ))}
          </ol>
          <button
            type="button"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/40 hover:bg-white/10"
            aria-label={stopped ? t('play_slideshow') : t('pause_slideshow')}
            onClick={() => setStopped((v) => !v)}
          >
            {stopped ? <Play className="h-4 w-4" aria-hidden /> : <Pause className="h-4 w-4" aria-hidden />}
          </button>
        </div>
      )}

      {/* Mobile: chấm nhỏ thay cho thanh chọn slide. */}
      {banners.length > 1 && (
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2 md:hidden">
          {banners.map((b, i) => (
            <button
              key={b.id}
              type="button"
              aria-label={t('go_to_slide', { index: i + 1 })}
              aria-current={i === index}
              className={cn('h-2 w-2 rounded-full bg-white/60', i === index && 'w-5 bg-white')}
              onClick={() => goTo(i)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
