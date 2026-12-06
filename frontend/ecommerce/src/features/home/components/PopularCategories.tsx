import { ImageCustom } from '@/components/custom';
import type { Category } from '@/graphql/types';
import { Link } from '@/i18n/routing';
import { IMAGE } from '@/utils/constants/path';
import { getTranslations } from 'next-intl/server';

interface PopularCategoriesProps {
  categories: Category[];
}

export default async function PopularCategories({ categories }: PopularCategoriesProps) {
  const t = await getTranslations('home');
  if (categories.length === 0) return null;

  return (
    <div className="mt-4 flex items-center gap-3 overflow-x-auto border-t pt-4 [scrollbar-width:none]">
      <span className="shrink-0 text-xs text-muted-foreground">{t('popular_categories')}</span>
      <ul className="flex gap-2">
        {categories.map((c) => (
          <li key={c.id}>
            <Link
              href={`/category/${c.slug}`}
              className="flex items-center gap-2 whitespace-nowrap rounded-full border bg-muted/40 py-1 ps-1 pe-3 text-xs font-medium hover:bg-muted"
            >
              <span className="relative h-6 w-6 overflow-hidden rounded-full bg-muted">
                <ImageCustom src={c.image || IMAGE.defaultImage} alt="" fill sizes="24px" className="object-cover" />
              </span>
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
