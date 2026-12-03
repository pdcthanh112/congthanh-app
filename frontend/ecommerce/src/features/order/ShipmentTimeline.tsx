'use client';

import { getShipmentForOrder } from '@/api/shippingApi';
import QueryError from '@/components/common/QueryError';
import { Skeleton } from '@/components/ui';
import { cn } from '@/lib/utils';
import { SHIPMENT_KEY } from '@/utils/constants/queryKey';
import { formatDateTime } from '@/utils/date';
import { useQuery } from '@tanstack/react-query';
import { Truck } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

export default function ShipmentTimeline({ orderId }: { orderId: string }) {
  const t = useTranslations('order.shipment');
  const locale = useLocale();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: [SHIPMENT_KEY, orderId],
    queryFn: () => getShipmentForOrder(orderId),
  });

  if (isPending) return <Skeleton className="h-24 w-full" />;
  if (isError) return <QueryError message={t('load_error')} onRetry={() => refetch()} />;
  if (!data) return null;

  const events = [...(data.events ?? [])].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));

  return (
    <section aria-labelledby="shipment-title" className="space-y-3">
      <h2 id="shipment-title" className="flex items-center gap-2 font-semibold">
        <Truck size={18} aria-hidden />
        {t('title')}
      </h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-muted-foreground">{t('carrier')}</dt>
        <dd>
          {data.carrier} · {data.serviceCode}
        </dd>
        {data.trackingNumber && (
          <>
            <dt className="text-muted-foreground">{t('tracking_number')}</dt>
            <dd className="font-mono">{data.trackingNumber}</dd>
          </>
        )}
        <dt className="text-muted-foreground">{t('status_label')}</dt>
        <dd>{t(`status.${data.status}`)}</dd>
      </dl>
      {events.length > 0 && (
        <ol className="space-y-3 border-s ps-4">
          {events.map((e, i) => (
            <li key={`${e.occurredAt}-${e.status}`} className="relative">
              <span
                aria-hidden
                className={cn(
                  'absolute -start-[1.3rem] top-1.5 h-2.5 w-2.5 rounded-full',
                  i === 0 ? 'bg-green-500' : 'bg-gray-300'
                )}
              />
              <p className={cn(i === 0 && 'font-medium')}>{t(`status.${e.status}`)}</p>
              <p className="text-xs text-muted-foreground">
                <time dateTime={e.occurredAt}>{formatDateTime(e.occurredAt, locale)}</time>
                {e.location && ` · ${e.location}`}
              </p>
              {e.note && <p className="text-sm">{e.note}</p>}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
