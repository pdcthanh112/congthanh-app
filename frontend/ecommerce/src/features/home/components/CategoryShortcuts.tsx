import { ImageCustom } from '@/components/custom';
import type { Category } from '@/graphql/types';
import { Link } from '@/i18n/routing';
import { IMAGE } from '@/utils/constants/path';
import { getTranslations } from 'next-intl/server';

interface CategoryShortcutsProps {
  categories: Category[];
}

export default async function CategoryShortcuts({ categories }: CategoryShortcutsProps) {
  const t = await getTranslations('home');
  if (categories.length === 0) return null;

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8" aria-labelledby="home-categories">
      <div className="overflow-hidden rounded-2xl border bg-background">
        <h2 id="home-categories" className="border-b px-5 py-4 text-base font-semibold uppercase tracking-wide text-muted-foreground">
          {t('categories')}
        </h2>
        <ul className="-me-px -mb-px grid grid-cols-4 sm:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))]">
          {categories.map((c) => (
            <li key={c.id} className="border-e border-b">
              <Link href={`/category/${c.slug}`} className="flex h-full flex-col items-center gap-3 px-2 py-5 text-center text-sm transition hover:bg-muted/50 hover:shadow-sm">
                <span className="relative h-16 w-16 overflow-hidden rounded-full bg-muted sm:h-20 sm:w-20">
                  <ImageCustom src={c.image || IMAGE.defaultImage} alt="" fill sizes="80px" className="object-cover" />
                </span>
                <span className="line-clamp-2 leading-snug">{c.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
