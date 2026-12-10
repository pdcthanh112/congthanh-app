'use client';

import ConfirmDialog from '@/components/common/ConfirmDialog';
import { ButtonCustom, ImageCustom } from '@/components/custom';
import { Separator, Skeleton } from '@/components/ui';
import CartLineItem from '@/features/cart/component/CartLineItem';
import { useClearCart, useMyCart } from '@/features/cart/hooks';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import { Link } from '@/i18n/routing';
import { login } from '@/lib/auth/actions';
import { IMAGE, PATH } from '@/utils/constants/path';
import { useSession } from 'next-auth/react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'react-toastify';

export default function CartView() {
  const t = useTranslations();
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const { status } = useSession();
  const { data: cart, isLoading, isError, error, isGuest } = useMyCart();
  const { mutate: clear } = useClearCart();

  if (status === 'loading' || isLoading) {
    return (
      <div className="space-y-3 bg-card p-4 rounded">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <p role="alert" className="p-4 bg-card rounded text-red-600">
        {errorMessage(error)}
      </p>
    );
  }

  if (!cart || cart.lines.length === 0) {
    return (
      <div className="w-full py-12 bg-card text-center rounded">
        <ImageCustom src={IMAGE.cartEmpty} alt="" width={80} height={80} className="mx-auto" />
        <p className="font-medium text-xl my-5">{t('cart.cart_empty')}</p>
        <ButtonCustom asChild className="bg-green-500 rounded-xl text-white">
          <Link href={PATH.HOME}>{t('common.back_to_home')}</Link>
        </ButtonCustom>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-4 items-start">
      <section className="w-full lg:flex-1 bg-card rounded px-4 py-2 divide-y">
        {cart.lines.map((line) => (
          <CartLineItem key={line.id} line={line} />
        ))}
        <div className="flex justify-end py-3">
          <ConfirmDialog title={t('cart.clear_cart_confirm')} onConfirm={() => clear(undefined, { onError: (e) => toast.error(errorMessage(e)) })}>
            <ButtonCustom variant="outline" size="sm">
              {t('cart.clear_cart')}
            </ButtonCustom>
          </ConfirmDialog>
        </div>
      </section>
      <aside className="w-full lg:w-80 bg-card rounded p-4 lg:sticky lg:top-4">
        <h2 className="font-semibold text-xl mb-3">{t('common.checkout')}</h2>
        <div className="flex justify-between">
          <span>{t('cart.items_count', { count: cart.itemCount })}</span>
          <span>{cart.subtotal.formatted}</span>
        </div>
        <div className="flex justify-between">
          <span>{t('common.shipping')}</span>
          <span>{t('cart.shipping_at_checkout')}</span>
        </div>
        <Separator className="my-3" />
        <div className="flex justify-between font-medium">
          <span>{t('cart.subtotal')}</span>
          <span>{cart.subtotal.formatted}</span>
        </div>
        {isGuest ? (
          <>
            <p className="mt-2 text-sm text-muted-foreground">{t('cart.guest_notice')}</p>
            <ButtonCustom className="w-full bg-primary text-primary-foreground hover:bg-primary/90 mt-3" onClick={() => login(`/${locale}/checkout`)}>
              {t('cart.login_to_checkout')}
            </ButtonCustom>
          </>
        ) : (
          <>
            {!cart.checkoutReady && (
              <p role="alert" className="mt-2 text-sm text-red-600">
                {t('cart.not_ready')}
              </p>
            )}
            <ButtonCustom asChild={cart.checkoutReady} disabled={!cart.checkoutReady} className="w-full bg-primary text-primary-foreground hover:bg-primary/90 mt-3">
              {cart.checkoutReady ? <Link href="/checkout">{t('common.checkout')}</Link> : <span>{t('common.checkout')}</span>}
            </ButtonCustom>
          </>
        )}
      </aside>
    </div>
  );
}
