'use client';

import { hasStockAlert, subscribeStockAlert, unsubscribeStockAlert } from '@/api/notificationApi';
import { ButtonCustom } from '@/components/custom';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import useAppModalStore from '@/store/useAppModal';
import { STOCK_ALERT_KEY } from '@/utils/constants/queryKey';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, BellOff } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { toast } from 'react-toastify';

export default function BackInStockButton({ productId }: { productId: string }) {
  const t = useTranslations('product');
  const errorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const { status } = useSession();
  const openModalAuth = useAppModalStore((s) => s.openModalAuth);
  const authenticated = status === 'authenticated';

  const { data: subscribed = false } = useQuery({
    queryKey: [STOCK_ALERT_KEY, productId],
    queryFn: () => hasStockAlert(productId),
    enabled: authenticated,
  });

  const mutation = useMutation({
    mutationFn: () => (subscribed ? unsubscribeStockAlert(productId) : subscribeStockAlert(productId)),
    onSuccess: () => {
      queryClient.setQueryData([STOCK_ALERT_KEY, productId], !subscribed);
      toast.success(subscribed ? t('stock_alert_off') : t('stock_alert_on'));
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const handleClick = () => (authenticated ? mutation.mutate() : openModalAuth());

  return (
    <ButtonCustom variant="outline" onClick={handleClick} loading={mutation.isPending} aria-pressed={subscribed}>
      {subscribed ? <BellOff size={16} aria-hidden /> : <Bell size={16} aria-hidden />}
      {subscribed ? t('stock_alert_cancel') : t('stock_alert')}
    </ButtonCustom>
  );
}
