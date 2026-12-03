'use client';

import { ButtonCustom, DialogCustom, TextareaCustom } from '@/components/custom';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import { useRouter } from '@/i18n/routing';
import useAppModalStore from '@/store/useAppModal';
import { MESSAGE_MAX_LENGTH } from '@/utils/constants/limits';
import { PATH } from '@/utils/constants/path';
import { useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'react-toastify';
import { useContactSeller, useContactSupport } from './hooks';

type StartConversationDialogProps = { target: 'seller'; productId: string; orderId?: never } | { target: 'support'; orderId?: string | null; productId?: never };

export default function StartConversationDialog(props: StartConversationDialogProps) {
  const t = useTranslations('message');
  const { status } = useSession();
  const openModalAuth = useAppModalStore((state) => state.openModalAuth);
  const router = useRouter();
  const errorMessage = useErrorMessage();
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState('');
  const seller = useContactSeller();
  const support = useContactSupport();
  const pending = seller.isPending || support.isPending;

  const handleOpen = () => (status === 'authenticated' ? setOpen(true) : openModalAuth());

  const handleSend = () => {
    const text = body.trim();
    if (!text) return;
    const callbacks = {
      onSuccess: ({ conversation }: { conversation: { id: string } }) => {
        setOpen(false);
        setBody('');
        router.push({ pathname: PATH.MESSAGE_PATH_URL.INBOX, query: { c: conversation.id } });
      },
      onError: (e: unknown) => toast.error(errorMessage(e)),
    };
    if (props.target === 'seller') seller.mutate({ productId: props.productId, body: text }, callbacks);
    else support.mutate({ body: text, orderId: props.orderId }, callbacks);
  };

  const title = t(props.target === 'seller' ? 'contact_seller' : 'contact_support');

  return (
    <>
      <ButtonCustom variant="outline" onClick={handleOpen}>
        {title}
      </ButtonCustom>
      <DialogCustom
        title={title}
        description={t('first_message_hint')}
        open={open}
        onOpenChange={setOpen}
        cancelLabel={t('cancel')}
        confirmLabel={t('send')}
        confirmLoading={pending}
        confirmDisabled={!body.trim()}
        onConfirm={handleSend}
      >
        <TextareaCustom label={t('compose')} hideLabel rows={4} maxLength={MESSAGE_MAX_LENGTH} value={body} onChange={(e) => setBody(e.target.value)} />
      </DialogCustom>
    </>
  );
}
