'use client';

import type { CheckoutShippingOption } from '@/graphql/types';
import { useTranslations } from 'next-intl';

interface ShippingOptionsProps {
  options: CheckoutShippingOption[];
  disabled?: boolean;
  onSelect: (option: CheckoutShippingOption) => void;
}

export default function ShippingOptions({ options, disabled, onSelect }: ShippingOptionsProps) {
  const t = useTranslations('checkout');

  return (
    <fieldset disabled={disabled} aria-busy={disabled}>
      <legend className="mb-2 font-medium">{t('shipping_method')}</legend>
      {options.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('no_shipping_options')}</p>
      ) : (
        <ul className="space-y-2">
          {options.map((o) => (
            <li key={`${o.carrier}/${o.serviceCode}`}>
              <label className="flex cursor-pointer items-center gap-3 rounded border border-border p-3 has-[:checked]:border-primary">
                <input type="radio" name="shipping-option" checked={o.selected} onChange={() => onSelect(o)} />
                <span className="flex-1">
                  <span className="font-medium">
                    {o.carrier} · {o.serviceName ?? o.serviceCode}
                  </span>
                  <span className="block text-sm text-muted-foreground">
                    {o.estimatedDaysMin === o.estimatedDaysMax
                      ? t('delivery_days', { count: o.estimatedDaysMax })
                      : t('delivery_days_range', { min: o.estimatedDaysMin, max: o.estimatedDaysMax })}
                  </span>
                </span>
                <span className="font-medium">{o.fee.amount === 0 ? t('free_shipping') : o.fee.formatted}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}
