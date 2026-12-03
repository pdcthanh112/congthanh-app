'use client';

import { openReturn } from '@/api/returnApi';
import { ButtonCustom, DialogCustom, SelectCustom } from '@/components/custom';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import { useRouter } from '@/i18n/routing';
import type { ReturnableLine } from '@/models/types';
import { REFUND_METHODS, RETURN_REASONS, type RefundMethod, type ReturnReason } from '@/utils/constants/enum';
import { PATH } from '@/utils/constants/path';
import { RETURN_KEY } from '@/utils/constants/queryKey';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'react-toastify';

interface ReturnRequestDialogProps {
  orderId: string;
  lines: ReturnableLine[];
}

type Selection = Record<string, { quantity: number; reason: ReturnReason }>;

export default function ReturnRequestDialog({ orderId, lines }: ReturnRequestDialogProps) {
  const t = useTranslations('return');
  const errorMessage = useErrorMessage();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [selection, setSelection] = useState<Selection>({});
  const [refundMethod, setRefundMethod] = useState<RefundMethod>('ORIGINAL_PAYMENT');

  const mutation = useMutation({
    mutationFn: () =>
      openReturn({
        orderId,
        refundMethod,
        lines: Object.entries(selection).map(([productId, v]) => ({ productId, ...v })),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [RETURN_KEY] });
      toast.success(t('submitted'));
      setOpen(false);
      router.push(PATH.MANAGE_PATH_URL.RETURN);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const toggleLine = (line: ReturnableLine) =>
    setSelection((s) => {
      const next = { ...s };
      if (next[line.productId]) delete next[line.productId];
      else next[line.productId] = { quantity: line.quantity, reason: 'DAMAGED' };
      return next;
    });

  const updateLine = (productId: string, patch: Partial<Selection[string]>) =>
    setSelection((s) => ({ ...s, [productId]: { ...s[productId], ...patch } }));

  return (
    <DialogCustom
      title={t('request_title')}
      description={t('request_description')}
      size="lg"
      open={open}
      onOpenChange={setOpen}
      trigger={<ButtonCustom variant="outline">{t('request')}</ButtonCustom>}
      cancelLabel={t('cancel')}
      confirmLabel={t('submit')}
      confirmLoading={mutation.isPending}
      confirmDisabled={Object.keys(selection).length === 0}
      onConfirm={() => mutation.mutate()}
    >
      <ul className="max-h-80 space-y-3 overflow-y-auto">
        {lines.map((line) => {
          const picked = selection[line.productId];
          const id = `return-${line.productId}`;
          return (
            <li key={line.productId} className="space-y-2 rounded border p-2">
              <label htmlFor={id} className="flex items-center gap-2">
                <input id={id} type="checkbox" checked={Boolean(picked)} onChange={() => toggleLine(line)} />
                <span className="line-clamp-2">{line.name}</span>
              </label>
              {picked && (
                <div className="grid grid-cols-2 gap-2 ps-6 text-sm">
                  <SelectCustom
                    label={t('quantity')}
                    value={String(picked.quantity)}
                    onValueChange={(v) => updateLine(line.productId, { quantity: Number(v) })}
                    options={Array.from({ length: line.quantity }, (_, i) => ({
                      value: String(i + 1),
                      label: String(i + 1),
                    }))}
                  />
                  <SelectCustom
                    label={t('reason')}
                    value={picked.reason}
                    onValueChange={(reason) => updateLine(line.productId, { reason })}
                    options={RETURN_REASONS.map((r) => ({ value: r, label: t(`reasons.${r}`) }))}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <SelectCustom
        label={t('refund_method')}
        value={refundMethod}
        onValueChange={setRefundMethod}
        options={REFUND_METHODS.map((m) => ({ value: m, label: t(`refund_methods.${m}`) }))}
      />
    </DialogCustom>
  );
}
