import { Suspense } from 'react';
import { setRequestLocale } from 'next-intl/server';
import PageSkeleton from '@/components/common/PageSkeleton';
import Inbox from '@/features/message/Inbox';
import type { Locale } from '@/lib/locales';

export default async function MessagesPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  // Inbox đọc ?c= bằng useSearchParams nên cần Suspense để trang vẫn render tĩnh được.
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Inbox />
    </Suspense>
  );
}
