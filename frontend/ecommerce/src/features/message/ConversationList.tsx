'use client';

import EmptyState from '@/components/common/EmptyState';
import QueryError from '@/components/common/QueryError';
import { Skeleton } from '@/components/ui';
import type { Conversation } from '@/graphql/types';
import { cn } from '@/lib/utils';
import { formatRelative } from '@/utils/date';
import { MessagesSquare } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMyConversations } from './hooks';

interface ConversationListProps {
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export const conversationTitle = (c: Conversation, t: (key: string) => string) => (c.kind === 'SUPPORT' ? t('support') : (c.product?.name ?? t('seller')));

export default function ConversationList({ selectedId, onSelect }: ConversationListProps) {
  const t = useTranslations('message');
  const locale = useLocale();
  const { data, isPending, isError, refetch } = useMyConversations();

  if (isPending)
    return (
      <div className="space-y-2 p-2" aria-busy>
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    );
  if (isError) return <QueryError onRetry={() => refetch()} />;
  if (data.conversations.items.length === 0) return <EmptyState icon={MessagesSquare} title={t('empty')} description={t('empty_hint')} />;

  return (
    <ul className="divide-y">
      {data.conversations.items.map((c) => (
        <li key={c.id}>
          <button
            type="button"
            onClick={() => onSelect(c.id)}
            aria-current={selectedId === c.id ? 'true' : undefined}
            className={cn('flex w-full flex-col gap-0.5 px-3 py-2 text-start hover:bg-muted', selectedId === c.id && 'bg-muted')}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="truncate font-medium">{conversationTitle(c, t)}</span>
              {c.unread > 0 && (
                <span className="rounded-full bg-red-500 px-1.5 text-xs text-white" aria-label={t('unread', { count: c.unread })}>
                  {c.unread}
                </span>
              )}
            </span>
            <span className="truncate text-sm text-muted-foreground">{c.lastMessagePreview}</span>
            {c.lastMessageAt && (
              <time dateTime={c.lastMessageAt} className="text-xs text-muted-foreground">
                {formatRelative(c.lastMessageAt, locale)}
              </time>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}
