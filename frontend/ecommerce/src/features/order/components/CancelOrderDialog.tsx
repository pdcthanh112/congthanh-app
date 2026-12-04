'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'react-toastify';
import { cancelOrder } from '@/api/orderApi';
import { ButtonCustom, DialogCustom, SelectCustom, TextareaCustom } from '@/components/custom';
import { useRouter } from '@/i18n/routing';

const REASONS = ['changed_mind', 'better_price', 'wrong_info', 'delivery_too_long', 'other'] as const;

export default function CancelOrderDialog({ orderCode }: { orderCode: string }) {
  const t = useTranslations('order.cancel');
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<(typeof REASONS)[number]>('changed_mind');
  const [note, setNote] = useState('');

  const mutation = useMutation({
    mutationFn: () => cancelOrder(orderCode, [t(`reasons.${reason}`), note.trim()].filter(Boolean).join(': ')),
    onSuccess: () => {
      toast.success(t('success'));
      setOpen(false);
      router.refresh();
    },
  });

  return (
    <DialogCustom
      title={t('title')}
      description={t('description')}
      open={open}
      onOpenChange={setOpen}
      trigger={<ButtonCustom variant="outline">{t('button')}</ButtonCustom>}
      cancelLabel={t('keep')}
      confirmLabel={t('confirm')}
      confirmVariant="destructive"
      confirmLoading={mutation.isPending}
      onConfirm={() => mutation.mutate()}
    >
      <div className="space-y-3">
        <SelectCustom
          label={t('reason')}
          value={reason}
          onValueChange={setReason}
          options={REASONS.map((r) => ({ value: r, label: t(`reasons.${r}`) }))}
        />
        <TextareaCustom label={t('note')} rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
    </DialogCustom>
  );
}
