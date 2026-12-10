'use client';

import { getMyClaims, openClaim } from '@/api/claimApi';
import { BadgeCustom, ButtonCustom, DialogCustom, SelectCustom, TextareaCustom } from '@/components/custom';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import { CLAIM_TYPES, type ClaimStatus, type ClaimType } from '@/utils/constants/enum';
import { CLAIM_DESCRIPTION_MAX_LENGTH, CLAIM_DESCRIPTION_MIN_LENGTH } from '@/utils/constants/limits';
import { CLAIM_KEY } from '@/utils/constants/queryKey';
import { formatDateTime } from '@/utils/date';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'react-toastify';

const STATUS_TONE: Record<ClaimStatus, 'warning' | 'success' | 'danger'> = {
  OPEN: 'warning',
  RESOLVED: 'success',
  REJECTED: 'danger',
};

export default function OrderClaims({ orderId }: { orderId: string }) {
  const t = useTranslations('claim');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<ClaimType>('NOT_RECEIVED');
  const [description, setDescription] = useState('');

  const { data } = useQuery({ queryKey: [CLAIM_KEY], queryFn: () => getMyClaims() });
  const claims = (data ?? []).filter((c) => c.orderId === orderId);
  const hasOpen = claims.some((c) => c.status === 'OPEN');

  const mutation = useMutation({
    mutationFn: () => openClaim({ orderId, type, description: description.trim() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [CLAIM_KEY] });
      toast.success(t('submitted'));
      setOpen(false);
      setDescription('');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <section aria-labelledby="order-claims" className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="order-claims" className="font-medium">
          {t('title')}
        </h2>
        {!hasOpen && (
          <DialogCustom
            title={t('open_title')}
            description={t('open_description')}
            open={open}
            onOpenChange={setOpen}
            trigger={
              <ButtonCustom variant="outline" size="sm">
                {t('open')}
              </ButtonCustom>
            }
            cancelLabel={t('cancel')}
            confirmLabel={t('submit')}
            confirmLoading={mutation.isPending}
            confirmDisabled={description.trim().length < CLAIM_DESCRIPTION_MIN_LENGTH}
            onConfirm={() => mutation.mutate()}
          >
            <div className="space-y-3">
              <SelectCustom label={t('type_label')} value={type} onValueChange={setType} options={CLAIM_TYPES.map((v) => ({ value: v, label: t(`type.${v}`) }))} />
              <TextareaCustom
                id="claim-description"
                label={t('description')}
                hint={t('description_hint', { min: CLAIM_DESCRIPTION_MIN_LENGTH })}
                rows={4}
                showCount
                maxLength={CLAIM_DESCRIPTION_MAX_LENGTH}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </DialogCustom>
        )}
      </div>
      {claims.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('none')}</p>
      ) : (
        <ul className="space-y-2">
          {claims.map((c) => (
            <li key={c.id} className="rounded border p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">{t(`type.${c.type}`)}</span>
                <BadgeCustom tone={STATUS_TONE[c.status]}>{t(`status.${c.status}`)}</BadgeCustom>
              </div>
              <p className="mt-1 whitespace-pre-line">{c.description}</p>
              {c.resolutionNote && (
                <p className="mt-2 rounded bg-muted p-2">
                  <span className="font-medium">{t('response')}: </span>
                  {c.resolutionNote}
                </p>
              )}
              <time dateTime={c.createdAt} className="mt-1 block text-xs text-muted-foreground">
                {formatDateTime(c.createdAt, locale)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
