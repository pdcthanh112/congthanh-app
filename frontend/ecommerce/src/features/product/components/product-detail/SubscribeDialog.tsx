'use client';

import { createSubscription } from '@/api/subscriptionApi';
import { ButtonCustom, DialogCustom, InputCustom, SelectCustom } from '@/components/custom';
import { useSavedPaymentMethods } from '@/features/wallet/hooks';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import { Link, useRouter } from '@/i18n/routing';
import useAppModalStore from '@/store/useAppModal';
import { SUBSCRIPTION_INTERVAL_DAYS } from '@/utils/constants/enum';
import { PATH } from '@/utils/constants/path';
import { SUBSCRIPTION_KEY } from '@/utils/constants/queryKey';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Repeat } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'react-toastify';

interface SubscribeDialogProps {
  productId: string;
  quantity: number;
  currency: string;
}

const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toLocaleDateString('en-CA');
};

/** Đăng ký giao định kỳ từ trang sản phẩm; trả bằng thẻ đã lưu (off-session) nên cần lưu thẻ trước. */
export default function SubscribeDialog({ productId, quantity, currency }: SubscribeDialogProps) {
  const t = useTranslations('subscription');
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { status } = useSession();
  const openModalAuth = useAppModalStore((s) => s.openModalAuth);
  const [open, setOpen] = useState(false);
  const [intervalDays, setIntervalDays] = useState<number>(SUBSCRIPTION_INTERVAL_DAYS[2]);
  const [firstDeliveryDate, setFirstDeliveryDate] = useState(tomorrow);
  const [cardToken, setCardToken] = useState<string | null>(null);
  const cards = useSavedPaymentMethods(open);

  const selectedCard = cardToken ?? cards.data?.find((c) => c.isDefault)?.token ?? cards.data?.[0]?.token ?? null;

  const mutation = useMutation({
    mutationFn: () =>
      createSubscription({
        lines: [{ productId, quantity }],
        intervalDays,
        firstDeliveryDate,
        paymentMethodRef: selectedCard ?? '',
        currency,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [SUBSCRIPTION_KEY] });
      toast.success(t('created'));
      setOpen(false);
      router.push(PATH.MANAGE_PATH_URL.SUBSCRIPTION);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const handleOpenChange = (next: boolean) => {
    if (next && status !== 'authenticated') {
      openModalAuth();
      return;
    }
    setOpen(next);
  };

  return (
    <DialogCustom
      title={t('subscribe_title')}
      description={t('subscribe_description')}
      open={open}
      onOpenChange={handleOpenChange}
      trigger={
        <ButtonCustom variant="outline">
          <Repeat size={16} aria-hidden />
          {t('subscribe')}
        </ButtonCustom>
      }
      cancelLabel={t('cancel')}
      confirmLabel={t('subscribe')}
      confirmLoading={mutation.isPending}
      confirmDisabled={!selectedCard}
      onConfirm={() => mutation.mutate()}
    >
      <div className="space-y-3">
        <SelectCustom
          label={t('interval')}
          value={String(intervalDays)}
          onValueChange={(v) => setIntervalDays(Number(v))}
          options={SUBSCRIPTION_INTERVAL_DAYS.map((d) => ({ value: String(d), label: t('every_days', { count: d }) }))}
        />
        <InputCustom
          id="subscription-first-delivery"
          type="date"
          label={t('first_delivery')}
          min={tomorrow()}
          value={firstDeliveryDate}
          onChange={(e) => setFirstDeliveryDate(e.target.value)}
        />
        {cards.data?.length === 0 ? (
          <p className="text-sm">
            {t('need_card')}{' '}
            <Link href={PATH.MANAGE_PATH_URL.WALLET} className="underline">
              {t('add_card_link')}
            </Link>
          </p>
        ) : (
          <SelectCustom
            label={t('payment_card')}
            value={selectedCard ?? ''}
            onValueChange={setCardToken}
            options={(cards.data ?? []).map((c) => ({ value: c.token, label: `${c.brand ?? ''} •••• ${c.last4 ?? ''}`.trim() }))}
          />
        )}
      </div>
    </DialogCustom>
  );
}
