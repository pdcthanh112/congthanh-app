'use client';

import QueryError from '@/components/common/QueryError';
import { ButtonCustom, InputCustom } from '@/components/custom';
import { Skeleton } from '@/components/ui';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import { Link } from '@/i18n/routing';
import { cn } from '@/lib/utils';
import { MESSAGE_MAX_LENGTH } from '@/utils/constants/limits';
import { formatDateTime } from '@/utils/date';
import { Send } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { conversationTitle } from './ConversationList';
import { useConversation, useMarkConversationRead, useMessages, useSendMessage } from './hooks';

export default function ConversationThread({ conversationId }: { conversationId: string }) {
  const t = useTranslations('message');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const [draft, setDraft] = useState('');
  const conversation = useConversation(conversationId);
  const messages = useMessages(conversationId);
  const send = useSendMessage(conversationId);
  const { mutate: markRead } = useMarkConversationRead();

  const ordered = (messages.data?.pages.flat() ?? []).slice().reverse();
  const latestSeq = ordered.at(-1)?.seq;
  const unread = conversation.data?.unread ?? 0;

  useEffect(() => {
    if (unread > 0 && latestSeq !== undefined) markRead({ conversationId, seq: latestSeq });
  }, [conversationId, latestSeq, unread, markRead]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body) return;
    send.mutate(body, { onSuccess: () => setDraft(''), onError: (err) => toast.error(errorMessage(err)) });
  };

  if (conversation.isError || messages.isError) return <QueryError onRetry={() => Promise.all([conversation.refetch(), messages.refetch()])} />;
  if (!conversation.data || messages.isPending)
    return (
      <div className="space-y-2 p-3" aria-busy>
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-10 w-2/3" />
        ))}
      </div>
    );

  const c = conversation.data;

  return (
    <div className="flex h-full flex-col">
      <header className="border-b px-3 py-2">
        <h2 className="font-medium">{conversationTitle(c, t)}</h2>
        {c.product?.slug && (
          <Link href={`/product/${c.product.slug}`} className="text-sm text-muted-foreground hover:underline">
            {t('view_product')}
          </Link>
        )}
      </header>
      <div className="flex-1 space-y-2 overflow-y-auto p-3" aria-live="polite">
        {messages.hasNextPage && (
          <ButtonCustom type="button" variant="link" size="sm" className="mx-auto block" disabled={messages.isFetchingNextPage} onClick={() => messages.fetchNextPage()}>
            {t('load_older')}
          </ButtonCustom>
        )}
        {ordered.map((m) => {
          const mine = m.senderId === c.customerId;
          return (
            <div key={m.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
              <div className={cn('max-w-[75%] rounded-lg px-3 py-2', mine ? 'bg-primary text-primary-foreground' : 'bg-muted')}>
                <p className="whitespace-pre-line break-words">{m.body}</p>
                <time dateTime={m.createdAt} className="block text-end text-xs opacity-70">
                  {formatDateTime(m.createdAt, locale, { dateStyle: 'short' })}
                </time>
              </div>
            </div>
          );
        })}
      </div>
      <form onSubmit={handleSend} className="flex gap-2 border-t p-2">
        <InputCustom
          id="message-draft"
          label={t('compose')}
          hideLabel
          wrapperClassName="flex-1"
          value={draft}
          maxLength={MESSAGE_MAX_LENGTH}
          placeholder={t('compose')}
          onChange={(e) => setDraft(e.target.value)}
        />
        <ButtonCustom type="submit" loading={send.isPending} disabled={!draft.trim()} aria-label={t('send')}>
          <Send size={16} aria-hidden />
        </ButtonCustom>
      </form>
    </div>
  );
}
