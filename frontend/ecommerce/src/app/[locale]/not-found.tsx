import EmptyState from '@/components/common/EmptyState';
import { Link } from '@/i18n/routing';
import { PATH } from '@/utils/constants/path';
import { SearchX } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

export default async function LocaleNotFound() {
  const t = await getTranslations('common');
  return (
    <EmptyState
      icon={SearchX}
      title={t('not_found_title')}
      description={t('not_found_description')}
      className="my-10"
      action={
        <Link href={PATH.HOME} className="hover:underline">
          {t('back_to_home')}
        </Link>
      }
    />
  );
}
