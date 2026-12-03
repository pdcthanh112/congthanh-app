import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui';
import MyReviewList from '@/features/review/MyReviewList';
import PendingReviewList from '@/features/review/PendingReviewList';
import type { Locale } from '@/lib/locales';

export default async function ManageReviewPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('review');

  return (
    <section className="space-y-4">
      <h1 className="text-xl font-semibold">{t('page_title')}</h1>
      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">{t('tab_pending')}</TabsTrigger>
          <TabsTrigger value="mine">{t('tab_mine')}</TabsTrigger>
        </TabsList>
        <TabsContent value="pending">
          <PendingReviewList />
        </TabsContent>
        <TabsContent value="mine">
          <MyReviewList />
        </TabsContent>
      </Tabs>
    </section>
  );
}
