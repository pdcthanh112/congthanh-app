'use client';

import { ButtonCustom, CardCustom } from '@/components/custom';
import type { Promotion } from '@/models/types';
import { formatDate } from '@/utils/date';
import { formatMoney } from '@/utils/helper';
import { Ticket } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'react-toastify';

export default function PromotionCard({ promotion }: { promotion: Promotion }) {
  const t = useTranslations('deal');
  const locale = useLocale();
  const p = promotion;
  const money = (amount: number | null) => (amount !== null && p.currency ? formatMoney({ amount, currency: p.currency }, locale) : null);

  const value = p.discountKind === 'PERCENTAGE' && p.discountValue !== null ? t('percent_off', { value: p.discountValue }) : money(p.discountValue);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(p.code);
    toast.success(t('code_copied', { code: p.code }));
  };

  return (
    <CardCustom className="flex flex-col gap-2 p-4" contentClassName="space-y-2 p-0">
      <div className="flex items-center gap-2">
        <Ticket size={18} aria-hidden className="text-primary" />
        <span className="text-lg font-semibold">{value}</span>
        <span className="ms-auto rounded bg-muted px-2 py-0.5 text-xs">{t.has(`type.${p.type}`) ? t(`type.${p.type}`) : p.type}</span>
      </div>
      {p.description && <p className="text-sm">{p.description}</p>}
      <ul className="text-sm text-muted-foreground">
        {p.minSubtotal !== null && p.minSubtotal > 0 && <li>{t('min_order', { amount: money(p.minSubtotal) ?? '' })}</li>}
        {p.maxDiscount !== null && p.maxDiscount > 0 && <li>{t('max_discount', { amount: money(p.maxDiscount) ?? '' })}</li>}
        {p.endsAt && <li>{t('ends_at', { date: formatDate(p.endsAt, locale) })}</li>}
      </ul>
      <div className="flex items-center justify-between gap-2">
        <code className="rounded border border-dashed px-2 py-1 font-mono">{p.code}</code>
        <ButtonCustom type="button" size="sm" variant="outline" onClick={handleCopy}>
          {t('copy_code')}
        </ButtonCustom>
      </div>
    </CardCustom>
  );
}
