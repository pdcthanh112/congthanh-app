'use client';

import { redeemGiftCard } from '@/api/walletApi';
import { ButtonCustom, InputCustom } from '@/components/custom';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import { GIFT_CARD_CODE_MAX_LENGTH } from '@/utils/constants/limits';
import { WALLET_KEY } from '@/utils/constants/queryKey';
import { formatMoney } from '@/utils/helper';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { toast } from 'react-toastify';

export default function GiftCardRedeemForm() {
  const t = useTranslations('wallet');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');

  const mutation = useMutation({
    mutationFn: () => redeemGiftCard(code.trim()),
    onSuccess: (m) => {
      queryClient.invalidateQueries({ queryKey: [WALLET_KEY] });
      toast.success(t('gift_card_redeemed', { amount: formatMoney({ amount: m.amount, currency: m.currency }, locale) }));
      setCode('');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (code.trim()) mutation.mutate();
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-2">
      <InputCustom
        id="gift-card-code"
        label={t('gift_card_code')}
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        maxLength={GIFT_CARD_CODE_MAX_LENGTH}
        autoComplete="off"
        placeholder="XXXX-XXXX-XXXX-XXXX"
        wrapperClassName="min-w-60 flex-1"
      />
      <ButtonCustom type="submit" loading={mutation.isPending} disabled={!code.trim()}>
        {t('redeem')}
      </ButtonCustom>
    </form>
  );
}
