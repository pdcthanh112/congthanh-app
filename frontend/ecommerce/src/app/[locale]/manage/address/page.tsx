'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Plus } from 'lucide-react';
import { toast } from 'react-toastify';
import { ButtonCustom, DialogCustom } from '@/components/custom';
import { Skeleton } from '@/components/ui';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import QueryError from '@/components/common/QueryError';
import type { ShippingAddress } from '@/graphql/types';
import AddressCard from '@/features/address/AddressCard';
import AddressForm from '@/features/address/AddressForm';
import {
  useCreateAddress,
  useDeleteAddress,
  useMyAddresses,
  useSetDefaultAddress,
  useUpdateAddress,
} from '@/features/address/hooks';
import { useErrorMessage } from '@/hooks/useErrorMessage';

type Editing = { kind: 'create' } | { kind: 'edit'; address: ShippingAddress } | null;

export default function AddressPage() {
  const t = useTranslations('address');
  const errorMessage = useErrorMessage();
  const { data, isLoading, isError, refetch } = useMyAddresses();
  const [editing, setEditing] = useState<Editing>(null);
  const create = useCreateAddress();
  const update = useUpdateAddress();
  const remove = useDeleteAddress();
  const setDefault = useSetDefaultAddress();

  const onError = (e: unknown) => toast.error(errorMessage(e));
  const onSaved = () => {
    toast.success(t('saved'));
    setEditing(null);
  };

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h1 className="text-xl">{t('title')}</h1>
        <ButtonCustom onClick={() => setEditing({ kind: 'create' })}>
          <Plus size={16} aria-hidden />
          {t('add')}
        </ButtonCustom>
      </div>

      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      )}

      {isError && <QueryError onRetry={() => refetch()} />}
      {!isLoading && !isError && (data?.addresses.length ?? 0) === 0 && <p className="py-6">{t('empty')}</p>}

      <ul className="divide-y">
        {data?.addresses.map((address) => (
          <li key={address.id} className="py-3">
            <AddressCard
              address={address}
              actions={
                <>
                  <ButtonCustom variant="link" size="sm" onClick={() => setEditing({ kind: 'edit', address })}>
                    {t('edit')}
                  </ButtonCustom>
                  {!address.isDefault && (
                    <>
                      <ButtonCustom
                        variant="outline"
                        size="sm"
                        loading={setDefault.isPending}
                        onClick={() => setDefault.mutate(address.id, { onError })}
                      >
                        {t('set_default')}
                      </ButtonCustom>
                      <ConfirmDialog
                        title={t('delete_confirm')}
                        onConfirm={() =>
                          remove.mutate(address.id, { onSuccess: () => toast.success(t('deleted')), onError })
                        }
                      >
                        <ButtonCustom variant="ghost" size="sm" className="text-red-600">
                          ✕<span className="sr-only">{t('delete_confirm')}</span>
                        </ButtonCustom>
                      </ConfirmDialog>
                    </>
                  )}
                </>
              }
            />
          </li>
        ))}
      </ul>

      <DialogCustom
        title={editing?.kind === 'edit' ? t('edit') : t('add')}
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        size="lg"
        className="max-h-[90vh] overflow-y-auto"
      >
          {editing && (
            <AddressForm
              initial={editing.kind === 'edit' ? editing.address : undefined}
              submitting={create.isPending || update.isPending}
              onCancel={() => setEditing(null)}
              onSubmit={(input, makeDefault) =>
                editing.kind === 'edit'
                  ? update.mutate({ id: editing.address.id, input }, { onSuccess: onSaved, onError })
                  : create.mutate({ input, makeDefault }, { onSuccess: onSaved, onError })
              }
            />
          )}
      </DialogCustom>
    </section>
  );
}
