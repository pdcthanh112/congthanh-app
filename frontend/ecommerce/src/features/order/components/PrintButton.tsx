'use client';

import { ButtonCustom } from '@/components/custom';
import { Printer } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function PrintButton() {
  const t = useTranslations('order');
  return (
    <ButtonCustom type="button" onClick={() => window.print()} className="print:hidden">
      <Printer size={16} aria-hidden />
      {t('print_invoice')}
    </ButtonCustom>
  );
}
