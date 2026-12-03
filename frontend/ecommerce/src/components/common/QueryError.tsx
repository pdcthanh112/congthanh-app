'use client';

import { ButtonCustom } from '@/components/custom';
import { cn } from '@/lib/utils';
import { AlertTriangle } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface QueryErrorProps {
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export default function QueryError({ message, onRetry, className }: QueryErrorProps) {
  const t = useTranslations('common');
  return (
    <div role="alert" className={cn('flex flex-col items-center gap-3 py-10 text-center', className)}>
      <AlertTriangle className="h-8 w-8 text-red-500" aria-hidden />
      <p>{message ?? t('load_error')}</p>
      {onRetry && (
        <ButtonCustom type="button" variant="outline" size="sm" onClick={onRetry}>
          {t('retry')}
        </ButtonCustom>
      )}
    </div>
  );
}
