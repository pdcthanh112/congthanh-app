'use client';

import QueryError from '@/components/common/QueryError';
import { CardCustom } from '@/components/custom';
import { Checkbox, Skeleton } from '@/components/ui';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import { useTranslations } from 'next-intl';
import { toast } from 'react-toastify';
import { useMyConsents, useSetConsent } from '../hooks';

export default function ConsentSettings() {
  const t = useTranslations('privacy');
  const errorMessage = useErrorMessage();
  const { data, isPending, isError, refetch } = useMyConsents();
  const set = useSetConsent();

  return (
    <CardCustom className="p-4" contentClassName="space-y-3 p-0">
      <h2 className="font-semibold">{t('consents_title')}</h2>
      {isPending && <Skeleton className="h-32 w-full" />}
      {isError && <QueryError onRetry={() => refetch()} />}
      <ul className="divide-y">
        {data?.map((c) => (
          <li key={c.purpose} className="flex items-start justify-between gap-4 py-3">
            <div>
              <label htmlFor={`consent-${c.purpose}`} className="font-medium">
                {t(`purpose.${c.purpose}.title`)}
              </label>
              <p className="text-sm text-muted-foreground">{t(`purpose.${c.purpose}.description`)}</p>
            </div>
            <Checkbox
              id={`consent-${c.purpose}`}
              checked={c.granted}
              disabled={set.isPending}
              onCheckedChange={(v) =>
                set.mutate(
                  { purpose: c.purpose, granted: v === true, source: 'SETTINGS' },
                  { onSuccess: () => toast.success(t('saved')), onError: (e) => toast.error(errorMessage(e)) }
                )
              }
            />
          </li>
        ))}
      </ul>
    </CardCustom>
  );
}
