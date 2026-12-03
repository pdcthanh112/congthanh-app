'use client';

import QueryError from '@/components/common/QueryError';
import { Link } from '@/i18n/routing';
import { PATH } from '@/utils/constants/path';
import * as Sentry from '@sentry/nextjs';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

export default function LocaleError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations('common');

  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <div className="mx-auto my-10 flex max-w-lg flex-col items-center">
      <QueryError message={t('page_error')} onRetry={reset} />
      <Link href={PATH.HOME} className="hover:underline">
        {t('back_to_home')}
      </Link>
    </div>
  );
}
