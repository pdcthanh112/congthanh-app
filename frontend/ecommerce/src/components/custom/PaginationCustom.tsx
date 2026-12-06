'use client';

import { buttonVariants } from '@/components/ui/button';
import { Pagination, PaginationContent, PaginationItem } from '@/components/ui/pagination';
import { Link } from '@/i18n/routing';
import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface PaginationCustomProps {
  page: number;
  totalPage: number;
  onChange?: (page: number) => void;
  getHref?: (page: number) => string;

  siblingCount?: number;
  className?: string;
}

export function pageRange(page: number, total: number, sibling = 1): (number | '…')[] {
  const pages: (number | '…')[] = [];
  const start = Math.max(2, page - sibling);
  const end = Math.min(total - 1, page + sibling);
  pages.push(1);
  if (start > 2) pages.push('…');
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push('…');
  if (total > 1) pages.push(total);
  return pages;
}

const itemClass = (active: boolean, disabled = false) => cn(buttonVariants({ variant: active ? 'outline' : 'ghost', size: 'icon' }), disabled && 'pointer-events-none opacity-50');

export default function PaginationCustom({ page, totalPage, onChange, getHref, siblingCount = 1, className }: PaginationCustomProps) {
  const t = useTranslations('common');
  if (totalPage <= 1) return null;

  const renderTarget = (target: number, label: React.ReactNode, opts: { ariaLabel?: string; active?: boolean }) => {
    const disabled = target < 1 || target > totalPage;
    const common = {
      'aria-label': opts.ariaLabel,
      'aria-current': opts.active ? ('page' as const) : undefined,
      className: itemClass(Boolean(opts.active), disabled),
    };
    if (getHref) {
      return disabled ? (
        <span {...common} aria-disabled>
          {label}
        </span>
      ) : (
        <Link href={getHref(target)} {...common}>
          {label}
        </Link>
      );
    }
    return (
      <button type="button" {...common} disabled={disabled} onClick={() => onChange?.(target)}>
        {label}
      </button>
    );
  };

  return (
    <Pagination aria-label={t('pagination')} className={cn('my-6', className)}>
      <PaginationContent className="flex-wrap">
        <PaginationItem>
          {renderTarget(page - 1, <ChevronLeft className="rtl:rotate-180" aria-hidden />, {
            ariaLabel: t('previous_page'),
          })}
        </PaginationItem>
        {pageRange(page, totalPage, siblingCount).map((p, i) =>
          p === '…' ? (
            <PaginationItem key={`gap-${i}`} aria-hidden className="flex size-9 items-center justify-center">
              <MoreHorizontal className="size-4" />
            </PaginationItem>
          ) : (
            <PaginationItem key={p}>{renderTarget(p, p, { active: p === page })}</PaginationItem>
          )
        )}
        <PaginationItem>
          {renderTarget(page + 1, <ChevronRight className="rtl:rotate-180" aria-hidden />, {
            ariaLabel: t('next_page'),
          })}
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
