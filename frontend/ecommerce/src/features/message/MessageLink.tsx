'use client';

import { Link } from '@/i18n/routing';
import { PATH } from '@/utils/constants/path';
import { MessagesSquare } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { useUnreadMessageCount } from './hooks';

export default function MessageLink() {
  const t = useTranslations('message');
  const { status } = useSession();
  const { data: unread = 0 } = useUnreadMessageCount();
  if (status !== 'authenticated') return null;

  return (
    <Link href={PATH.MESSAGE_PATH_URL.INBOX} className="relative" aria-label={unread > 0 ? `${t('title')}: ${t('unread', { count: unread })}` : t('title')}>
      <MessagesSquare size={26} aria-hidden />
      {unread > 0 && (
        <span className="absolute -top-1 -end-1 h-4 min-w-4 rounded-full bg-primary text-primary-foreground px-1 text-center text-[10px] font-bold leading-4">{unread}</span>
      )}
    </Link>
  );
}
