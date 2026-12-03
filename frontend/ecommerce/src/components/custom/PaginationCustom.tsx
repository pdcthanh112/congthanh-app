'use client';

import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { pageRange } from '@/components/common/PaginationComponent';
import { Pagination, PaginationContent, PaginationItem } from '@/components/ui/pagination';
import { buttonVariants } from '@/components/ui/button';
import { Link } from '@/i18n/routing';
import { cn } from '@/lib/utils';

interface PaginationCustomProps {
  /** Trang hiện tại, tính từ 1. */
  page: number;
  totalPage: number;
  /** Chế độ state phía client: bấm nút gọi onChange. */
  onChange?: (page: number) => void;
  /**
   * Chế độ link (SEO, giữ trang trên URL): trả đường dẫn của từng trang.
   * Có getHref thì dùng Link, bỏ qua onChange.
   */
  getHref?: (page: number) => string;
  /** Số trang hiện hai bên trang hiện tại. */
  siblingCount?: number;
  className?: string;
}

const itemClass = (active: boolean, disabled = false) =>
  cn(
    buttonVariants({ variant: active ? 'outline' : 'ghost', size: 'icon' }),
    disabled && 'pointer-events-none opacity-50'
  );

/** Phân trang chuẩn của app, dựng trên Pagination của shadcn; ẩn khi chỉ có 1 trang. */
export default function PaginationCustom({
  page,
  totalPage,
  onChange,
  getHref,
  siblingCount = 1,
  className,
}: PaginationCustomProps) {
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
