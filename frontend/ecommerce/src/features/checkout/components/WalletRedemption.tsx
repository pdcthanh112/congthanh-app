'use client';

import { InputCustom } from '@/components/custom';
import { useMyLoyalty, useMyStoredValueAccounts } from '@/features/wallet/hooks';
import { SPENDABLE_STORED_VALUE_KINDS } from '@/utils/constants/enum';
import { formatMoney } from '@/utils/helper';
import { useLocale, useTranslations } from 'next-intl';

export interface WalletRedemptionValue {
  storeCredit: number;
  loyaltyPoints: number;
}

interface WalletRedemptionProps {
  currency: string;
  orderTotal: number;
  value: WalletRedemptionValue;
  onChange: (value: WalletRedemptionValue) => void;
}

const spendable = new Set<string>(SPENDABLE_STORED_VALUE_KINDS);

export default function WalletRedemption({ currency, orderTotal, value, onChange }: WalletRedemptionProps) {
  const t = useTranslations('checkout');
  const locale = useLocale();
  const { data: accounts } = useMyStoredValueAccounts();
  const { data: loyalty } = useMyLoyalty();

  const credit = (accounts ?? []).filter((a) => spendable.has(a.kind) && a.status === 'ACTIVE' && a.currency === currency).reduce((sum, a) => sum + a.available, 0);
  const maxCredit = Math.min(credit, orderTotal);
  const points = loyalty?.available ?? 0;

  if (maxCredit <= 0 && points <= 0) return null;

  const clamp = (n: number, max: number) => (Number.isFinite(n) ? Math.min(Math.max(n, 0), max) : 0);

  return (
    <section aria-labelledby="checkout-wallet" className="space-y-3">
      <h2 id="checkout-wallet" className="font-medium">
        {t('use_wallet')}
      </h2>
      {maxCredit > 0 && (
        <InputCustom
          id="checkout-store-credit"
          type="number"
          min={0}
          max={maxCredit}
          step="any"
          label={t('store_credit_label', { available: formatMoney({ amount: credit, currency }, locale) })}
          value={value.storeCredit || ''}
          onChange={(e) => onChange({ ...value, storeCredit: clamp(Number(e.target.value), maxCredit) })}
        />
      )}
      {points > 0 && (
        <InputCustom
          id="checkout-loyalty-points"
          type="number"
          min={0}
          max={points}
          step={1}
          label={t('loyalty_points_label', { available: new Intl.NumberFormat(locale).format(points) })}
          value={value.loyaltyPoints || ''}
          onChange={(e) => onChange({ ...value, loyaltyPoints: Math.trunc(clamp(Number(e.target.value), points)) })}
        />
      )}
    </section>
  );
}
