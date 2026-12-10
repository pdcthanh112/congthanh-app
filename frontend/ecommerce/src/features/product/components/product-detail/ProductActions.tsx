'use client';

import { ButtonCustom } from '@/components/custom';
import { Link } from '@/i18n/routing';
import useCompareStore from '@/store/useCompareStore';
import { COMPARE_MAX_PRODUCTS } from '@/utils/constants/limits';
import { PATH } from '@/utils/constants/path';
import { GitCompare, Share2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'react-toastify';

export default function ProductActions({ slug, name }: { slug: string; name: string }) {
  const t = useTranslations('product');
  const comparing = useCompareStore((s) => s.slugs.includes(slug));
  const count = useCompareStore((s) => s.slugs.length);
  const toggle = useCompareStore((s) => s.toggle);

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: name, url });
      } catch {
        // Khách đóng hộp chia sẻ: không phải lỗi.
      }
      return;
    }
    await navigator.clipboard.writeText(url);
    toast.success(t('link_copied'));
  };

  const handleCompare = () => {
    if (!toggle(slug)) toast.warn(t('compare_full', { max: COMPARE_MAX_PRODUCTS }));
  };

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <ButtonCustom type="button" variant="ghost" size="sm" onClick={handleShare}>
        <Share2 size={16} aria-hidden />
        {t('share')}
      </ButtonCustom>
      <ButtonCustom type="button" variant="ghost" size="sm" aria-pressed={comparing} onClick={handleCompare}>
        <GitCompare size={16} aria-hidden />
        {comparing ? t('remove_from_compare') : t('add_to_compare')}
      </ButtonCustom>
      {count > 0 && (
        <Link href={PATH.COMPARE} className="underline">
          {t('view_compare', { count })}
        </Link>
      )}
    </div>
  );
}
