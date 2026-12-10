'use client';

import QueryError from '@/components/common/QueryError';
import { ButtonCustom, ImageCustom, InputCustom } from '@/components/custom';
import { Separator, Skeleton } from '@/components/ui';
import type { Cart, CheckoutResult } from '@/graphql/types';
import { IMAGE } from '@/utils/constants/path';
import { formatMoney } from '@/utils/helper';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

interface CheckoutSummaryProps {
  cart: Cart | undefined;
  cartLoading: boolean;
  cartError: boolean;
  onRetryCart: () => void;
  session: CheckoutResult | null;
  quoting: boolean;
  amountDue: number | null;
  onApplyPromotion: (code: string) => void;
  onRemovePromotion: () => void;
}

export default function CheckoutSummary(props: CheckoutSummaryProps) {
  const { cart, session, quoting } = props;
  const t = useTranslations('checkout');
  const tc = useTranslations('common');
  const locale = useLocale();
  const [code, setCode] = useState('');

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim()) props.onApplyPromotion(code.trim());
  };

  return (
    <aside className="w-full rounded-md border border-border px-3 pb-5 pt-2 lg:w-80">
      <h2 className="mb-2 text-lg font-medium">{t('order_detail')}</h2>
      {props.cartLoading && <Skeleton className="h-24 w-full" />}
      {props.cartError && <QueryError onRetry={props.onRetryCart} />}
      <ul className="mb-3 divide-y">
        {cart?.lines.map((line) => (
          <li key={line.id} className="flex items-center gap-2 py-2">
            <ImageCustom src={line.product?.thumbnail || IMAGE.defaultImage} alt="" width={48} height={48} className="border border-border object-cover" />
            <span className="line-clamp-2 min-w-0 flex-1 text-sm">{line.product?.name}</span>
            <span className="shrink-0 text-sm">
              {line.quantity} × {line.unitPrice?.formatted}
            </span>
          </li>
        ))}
      </ul>

      <dl className="space-y-1" aria-busy={quoting}>
        <div className="flex justify-between">
          <dt>{tc('subtotal')}</dt>
          <dd>{session?.subtotal.formatted ?? cart?.subtotal?.formatted}</dd>
        </div>
        <div className="flex justify-between">
          <dt>{tc('shipping')}</dt>
          <dd>{session ? session.shippingFee.formatted : t('calculated_after_address')}</dd>
        </div>
        <div className="flex justify-between">
          <dt>{tc('tax')}</dt>
          <dd>{session ? session.tax.formatted : t('calculated_after_address')}</dd>
        </div>
        {session && session.discount.amount > 0 && (
          <div className="flex justify-between text-green-700">
            <dt>
              {t('discount')} {session.promotionCode && `(${session.promotionCode})`}
            </dt>
            <dd>-{session.discount.formatted}</dd>
          </div>
        )}
      </dl>

      {session?.promotionCode && !session.promotionError ? (
        <div className="mt-3 flex items-center justify-between text-sm">
          <span>{t('voucher_applied_code', { code: session.promotionCode })}</span>
          <ButtonCustom type="button" variant="ghost" size="sm" onClick={props.onRemovePromotion} disabled={quoting}>
            {tc('remove')}
          </ButtonCustom>
        </div>
      ) : (
        <form className="mt-3 flex items-start gap-2" onSubmit={handleApply}>
          <InputCustom
            id="voucher"
            label={t('voucher')}
            hideLabel
            wrapperClassName="flex-1"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={t('voucher_placeholder')}
            error={session?.promotionError ? t('voucher_invalid') : null}
          />
          <ButtonCustom type="submit" variant="outline" loading={quoting} disabled={!session}>
            {tc('apply')}
          </ButtonCustom>
        </form>
      )}

      <Separator className="my-3" />
      <div className="flex justify-between text-lg font-medium">
        <span className="text-yellow-600">{t('order_total')}</span>
        <span>{session?.total.formatted ?? cart?.subtotal?.formatted}</span>
      </div>
      {session && props.amountDue !== null && props.amountDue !== session.total.amount && (
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>{t('amount_due')}</span>
          <span>{formatMoney({ amount: props.amountDue, currency: session.total.currency }, locale)}</span>
        </div>
      )}
    </aside>
  );
}
