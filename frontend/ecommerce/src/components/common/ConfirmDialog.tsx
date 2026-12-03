'use client';

import { DialogCustom } from '@/components/custom';
import { useTranslations } from 'next-intl';
import React, { useState } from 'react';

type Props = {
  title: string;
  description?: string;
  onConfirm: () => void;
  children: React.ReactElement;
};

export default function ConfirmDialog({ title, description, onConfirm, children }: Props) {
  const [open, setOpen] = useState(false);
  const t = useTranslations('common');

  return (
    <DialogCustom
      title={title}
      description={description}
      trigger={children}
      open={open}
      onOpenChange={setOpen}
      size="sm"
      cancelLabel={t('no')}
      confirmLabel={t('yes')}
      confirmVariant="destructive"
      onConfirm={() => {
        setOpen(false);
        onConfirm();
      }}
    />
  );
}
