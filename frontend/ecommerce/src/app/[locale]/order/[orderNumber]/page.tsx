import React from 'react';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CardCustom, ImageCustom } from '@/components/custom';
import { getOrder } from '@/api/orderApi';
import { Separator } from '@/components/ui';
import StartConversationDialog from '@/features/message/StartConversationDialog';
import CancelOrderDialog from '@/features/order/CancelOrderDialog';
import OrderStatusBadge from '@/features/order/OrderStatusBadge';
import ShipmentTimeline from '@/features/order/ShipmentTimeline';
import ReturnRequestDialog from '@/features/return/ReturnRequestDialog';
import { Link } from '@/i18n/routing';
import type { Locale } from '@/lib/locales';
import type { ReturnableLine } from '@/models/types';
import { IMAGE, PATH } from '@/utils/constants/path';
import { CANCELLABLE_STATUSES, DELIVERED_STATUSES } from '@/utils/constants/status';
import { formatDateTime } from '@/utils/date';

type Props = { params: Promise<{ locale: Locale; orderNumber: string }> };

export default async function OrderDetailPage({ params }: Props) {
  const { locale, orderNumber } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('order');

  // Gọi ở server bằng token của phiên (đọc từ cookie httpOnly), không lộ token xuống trình duyệt.
  const order = await getOrder(decodeURIComponent(orderNumber)).catch(() => null);
  if (!order) notFound();

  const address = order.shippingAddress;
  const delivered = DELIVERED_STATUSES.includes(order.status);
  // Dòng đã bị xoá sản phẩm thì không trả được vì returns-service cần productId.
  const returnableLines: ReturnableLine[] = order.lines.flatMap((l) =>
    l.product ? [{ productId: l.product.id, name: l.name, quantity: l.quantity }] : []
  );

  return (
    <CardCustom className="mx-auto my-6 w-full max-w-5xl p-4 sm:p-6" contentClassName="space-y-5 p-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/order" className="text-sm hover:underline">
          ← {t('back_to_orders')}
        </Link>
        <div className="flex items-center gap-3">
          <h1 className="font-semibold">
            {t('order_code')}: <span className="opacity-80">{order.orderCode}</span>
          </h1>
          <OrderStatusBadge status={order.status} />
        </div>
      </div>

      <div className="text-sm text-muted-foreground">
        {t('placed_at')}: {formatDateTime(order.placedAt, locale)}
        {order.paymentMethod && (
          <>
            {' · '}
            {t('payment_method')}: {order.paymentMethod}
          </>
        )}
      </div>

      {order.cancelReason && (
        <p className="rounded bg-red-50 p-3 text-sm text-red-700">
          {t('cancel_reason')}: {order.cancelReason}
        </p>
      )}

      <ShipmentTimeline orderId={order.orderId} />

      <ul className="divide-y">
        {order.lines.map((line, i) => (
          <li key={`${line.sku ?? line.name}-${i}`} className="flex items-center gap-3 py-3">
            <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded">
              <ImageCustom
                src={line.product?.thumbnail || IMAGE.defaultImage}
                alt={line.name}
                fill
                sizes="64px"
                className="object-cover"
              />
            </span>
            <div className="min-w-0 flex-1">
              {line.product?.slug ? (
                <Link href={`/product/${line.product.slug}`} className="line-clamp-2 hover:underline">
                  {line.name}
                </Link>
              ) : (
                <span className="line-clamp-2">{line.name}</span>
              )}
              <div className="text-sm text-muted-foreground">
                {line.unitPrice.formatted} × {line.quantity}
              </div>
            </div>
            <span className="font-medium">{line.total.formatted}</span>
          </li>
        ))}
      </ul>

      <Separator />

      <div className="grid gap-6 md:grid-cols-2">
        {address && (
          <section>
            <h2 className="mb-2 font-semibold">{t('shipping_address')}</h2>
            <p>
              {address.fullName} · {address.phone}
            </p>
            <p className="text-sm text-muted-foreground">
              {[address.line1, address.line2, address.ward, address.district, address.city, address.country]
                .filter(Boolean)
                .join(', ')}
            </p>
            {order.note && <p className="mt-2 text-sm italic">{order.note}</p>}
          </section>
        )}
        <section className="space-y-1 md:text-end">
          <div>
            {t('subtotal')}: {order.subtotal.formatted}
          </div>
          {order.discount.amount > 0 && (
            <div>
              {t('discount')}
              {order.promotionCode && ` (${order.promotionCode})`}: -{order.discount.formatted}
            </div>
          )}
          <div className="text-lg font-semibold">
            {t('total')}: {order.total.formatted}
          </div>
        </section>
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <StartConversationDialog target="support" orderId={order.orderId} />
        {delivered && returnableLines.length > 0 && (
          <ReturnRequestDialog orderId={order.orderId} lines={returnableLines} />
        )}
        {delivered && (
          <Link
            href={PATH.MANAGE_PATH_URL.REVIEW}
            className="inline-flex items-center rounded-md border px-4 text-sm hover:bg-muted"
          >
            {t('write_review')}
          </Link>
        )}
        {CANCELLABLE_STATUSES.includes(order.status) && <CancelOrderDialog orderCode={order.orderCode} />}
      </div>
    </CardCustom>
  );
}
