'use client';

import ConfirmDialog from '@/components/common/ConfirmDialog';
import QueryError from '@/components/common/QueryError';
import { ButtonCustom, CardCustom } from '@/components/custom';
import { Skeleton } from '@/components/ui';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import { PRIVACY_REQUEST_TYPES, type PrivacyRequestType } from '@/utils/constants/enum';
import { formatDate } from '@/utils/date';
import { useSession } from 'next-auth/react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'react-toastify';
import { useMyPrivacyRequests, useOpenPrivacyRequest } from '../hooks';

export default function PrivacyRequests() {
  const t = useTranslations('privacy');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const { data: session } = useSession();
  const { data, isPending, isError, refetch } = useMyPrivacyRequests();
  const open = useOpenPrivacyRequest();

  const inProgress = new Set((data ?? []).filter((r) => r.status === 'IN_PROGRESS').map((r) => r.type));

  const handleOpen = (type: PrivacyRequestType) =>
    open.mutate({ type, email: session?.user?.email ?? '' }, { onSuccess: () => toast.success(t('request_opened')), onError: (e) => toast.error(errorMessage(e)) });

  return (
    <CardCustom className="p-4" contentClassName="space-y-4 p-0">
      <h2 className="font-semibold">{t('requests_title')}</h2>
      <div className="flex flex-wrap gap-3">
        {PRIVACY_REQUEST_TYPES.map((type) => (
          <ConfirmDialog key={type} title={t(`request.${type}.confirm`)} onConfirm={() => handleOpen(type)}>
            <ButtonCustom variant={type === 'DELETE' ? 'destructive' : 'outline'} disabled={inProgress.has(type) || open.isPending}>
              {t(`request.${type}.action`)}
            </ButtonCustom>
          </ConfirmDialog>
        ))}
      </div>
      {isPending && <Skeleton className="h-16 w-full" />}
      {isError && <QueryError onRetry={() => refetch()} />}
      {data && data.length > 0 && (
        <ul className="divide-y text-sm">
          {data.map((r) => (
            <li key={r.id} className="flex flex-wrap justify-between gap-2 py-2">
              <span className="font-medium">{t.has(`request.${r.type}.name`) ? t(`request.${r.type}.name`) : r.type}</span>
              <span>{t(`status.${r.status}`)}</span>
              <span className="text-muted-foreground">
                {r.completedAt ? t('completed_at', { date: formatDate(r.completedAt, locale) }) : t('due_at', { date: formatDate(r.dueAt, locale) })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </CardCustom>
  );
}
