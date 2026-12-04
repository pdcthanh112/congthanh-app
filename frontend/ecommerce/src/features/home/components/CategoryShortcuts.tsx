import { getRootCategories } from '@/api/categoryApi';
import { ImageCustom } from '@/components/custom';
import { Link } from '@/i18n/routing';
import { HOME_CATEGORY_SHORTCUTS } from '@/utils/constants/limits';
import { IMAGE } from '@/utils/constants/path';
import { getTranslations } from 'next-intl/server';

export default async function CategoryShortcuts() {
  const t = await getTranslations('home');
  const categories = await getRootCategories().catch(() => []);
  if (categories.length === 0) return null;

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-6" aria-labelledby="home-categories">
      <h2 id="home-categories" className="mb-4 text-xl font-semibold">
        {t('categories')}
      </h2>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
        {categories.slice(0, HOME_CATEGORY_SHORTCUTS).map((c) => (
          <li key={c.id}>
            <Link href={`/category/${c.slug}`} className="flex flex-col items-center gap-2 rounded p-2 text-center text-sm hover:bg-muted">
              <span className="relative h-16 w-16 overflow-hidden rounded-full bg-muted">
                <ImageCustom src={c.image || IMAGE.defaultImage} alt="" fill sizes="64px" className="object-cover" />
              </span>
              <span className="line-clamp-2">{c.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
