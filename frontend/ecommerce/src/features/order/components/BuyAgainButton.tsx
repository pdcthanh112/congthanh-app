'use client';

import { ButtonCustom } from '@/components/custom';
import { useAddProductToCart } from '@/features/cart/hooks';
import { useRouter } from '@/i18n/routing';
import { PATH } from '@/utils/constants/path';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'react-toastify';

interface BuyAgainButtonProps {
  lines: {
    productId: string;
    quantity: number;
  }[];
}

export default function BuyAgainButton({ lines }: BuyAgainButtonProps) {
  const t = useTranslations('order');
  const router = useRouter();
  const add = useAddProductToCart();
  const [running, setRunning] = useState(false);

  const handleClick = async () => {
    setRunning(true);
    let failed = 0;
    for (const line of lines) {
      try {
        await add.mutateAsync({ productId: line.productId, quantity: line.quantity });
      } catch {
        failed += 1;
      }
    }
    setRunning(false);
    if (failed === lines.length) {
      toast.error(t('buy_again_failed'));
      return;
    }
    if (failed > 0) toast.warn(t('buy_again_partial', { count: failed }));
    router.push(PATH.CART_PATH_URL.CART);
  };

  return (
    <ButtonCustom type="button" variant="outline" onClick={handleClick} loading={running} disabled={lines.length === 0}>
      {t('buy_again')}
    </ButtonCustom>
  );
}
