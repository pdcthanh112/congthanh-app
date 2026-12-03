'use client';

import { CardCustom } from '@/components/custom';
import { usePathname, useRouter } from '@/i18n/routing';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import ConversationList from './ConversationList';
import ConversationThread from './ConversationThread';
import StartConversationDialog from './StartConversationDialog';

export default function Inbox() {
  const t = useTranslations('message');
  const router = useRouter();
  const pathname = usePathname();
  const selectedId = useSearchParams().get('c');

  const handleSelect = (id: string) => router.replace({ pathname, query: { c: id } }, { scroll: false });

  return (
    <CardCustom className="mx-auto my-6 w-full max-w-6xl p-0" contentClassName="p-0">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h1 className="text-xl font-semibold">{t('title')}</h1>
        <StartConversationDialog target="support" />
      </div>
      <div className="grid h-[70vh] md:grid-cols-3">
        <aside className={cn('overflow-y-auto border-e', selectedId && 'hidden md:block')} aria-label={t('conversations')}>
          <ConversationList selectedId={selectedId} onSelect={handleSelect} />
        </aside>
        <section className={cn('md:col-span-2', !selectedId && 'hidden md:block')}>
          {selectedId ? <ConversationThread key={selectedId} conversationId={selectedId} /> : <p className="p-6 text-center text-muted-foreground">{t('select_conversation')}</p>}
        </section>
      </div>
    </CardCustom>
  );
}
