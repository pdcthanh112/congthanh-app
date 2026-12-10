import type { Order } from '@/api/orderApi';
import { Link } from '@/i18n/routing';
import type { Locale } from '@/lib/locales';
import { FOOTER_CONTACT } from '@/utils/constants/footer';
import { formatDateTime } from '@/utils/date';
import { getTranslations } from 'next-intl/server';
import PrintButton from './PrintButton';

export default async function InvoiceView({ order, locale }: { order: Order; locale: Locale }) {
  const t = await getTranslations('order');
  const tc = await getTranslations('common');
  const address = order.shippingAddress;

  return (
    <article className="mx-auto my-6 w-full max-w-3xl space-y-6 bg-card p-6 print:my-0 print:max-w-none print:p-0">
      <div className="flex items-center justify-between print:hidden">
        <Link href={`/order/${encodeURIComponent(order.orderCode)}`} className="text-sm hover:underline">
          ← {t('back_to_order')}
        </Link>
        <PrintButton />
      </div>

      <header className="flex flex-wrap justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{t('invoice')}</h1>
          <p className="text-sm">
            {t('order_code')}: {order.orderCode}
          </p>
          <p className="text-sm">
            {t('placed_at')}: {formatDateTime(order.placedAt, locale)}
          </p>
        </div>
        <div className="text-sm sm:text-end">
          <p className="font-medium">{tc('title')}</p>
          <p>{FOOTER_CONTACT.address}</p>
          <p>{FOOTER_CONTACT.email}</p>
        </div>
      </header>

      {address && (
        <section className="text-sm">
          <h2 className="font-medium">{t('bill_to')}</h2>
          <p>
            {address.fullName} · {address.phone}
          </p>
          <p>{[address.line1, address.line2, address.ward, address.district, address.city, address.postalCode, address.country].filter(Boolean).join(', ')}</p>
        </section>
      )}

      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-start">
            <th className="py-2 text-start">{t('item')}</th>
            <th className="py-2 text-end">{t('quantity')}</th>
            <th className="py-2 text-end">{t('unit_price')}</th>
            <th className="py-2 text-end">{t('line_total')}</th>
          </tr>
        </thead>
        <tbody>
          {order.lines.map((l, i) => (
            <tr key={`${l.sku ?? l.name}-${i}`} className="border-b">
              <td className="py-2">
                {l.name}
                {l.sku && <span className="block text-xs text-muted-foreground">SKU {l.sku}</span>}
              </td>
              <td className="py-2 text-end">{l.quantity}</td>
              <td className="py-2 text-end">{l.unitPrice.formatted}</td>
              <td className="py-2 text-end">{l.total.formatted}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="ms-auto w-full max-w-xs space-y-1 text-sm">
        <div className="flex justify-between">
          <dt>{t('subtotal')}</dt>
          <dd>{order.subtotal.formatted}</dd>
        </div>
        {order.discount.amount > 0 && (
          <div className="flex justify-between">
            <dt>
              {t('discount')} {order.promotionCode && `(${order.promotionCode})`}
            </dt>
            <dd>-{order.discount.formatted}</dd>
          </div>
        )}
        <div className="flex justify-between border-t pt-1 text-base font-semibold">
          <dt>{t('total')}</dt>
          <dd>{order.total.formatted}</dd>
        </div>
        {order.paymentMethod && (
          <div className="flex justify-between text-muted-foreground">
            <dt>{t('payment_method')}</dt>
            <dd>{order.paymentMethod}</dd>
          </div>
        )}
      </dl>
    </article>
  );
}
