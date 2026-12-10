'use client';

import { getProductDetail } from '@/api/productApi';
import EmptyState from '@/components/common/EmptyState';
import StarRating from '@/components/common/StarRating';
import { ButtonCustom, ImageCustom } from '@/components/custom';
import { Skeleton } from '@/components/ui';
import type { ProductDetail } from '@/graphql/types';
import { Link } from '@/i18n/routing';
import useCompareStore from '@/store/useCompareStore';
import { IMAGE, PATH } from '@/utils/constants/path';
import { COMPARE_KEY } from '@/utils/constants/queryKey';
import { useQueries } from '@tanstack/react-query';
import { GitCompare, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

function attributeNames(products: ProductDetail[]): string[] {
  const names = new Set<string>();
  for (const p of products) for (const a of p.attributes) names.add(a.name);
  return [...names];
}

export default function CompareView() {
  const t = useTranslations('product');
  const slugs = useCompareStore((s) => s.slugs);
  const remove = useCompareStore((s) => s.remove);
  const clear = useCompareStore((s) => s.clear);

  const results = useQueries({
    queries: slugs.map((slug) => ({ queryKey: [COMPARE_KEY, slug], queryFn: () => getProductDetail(slug), staleTime: 60_000 })),
  });
  const loading = results.some((r) => r.isPending);
  const entries = results.flatMap((r, i) => (r.data && slugs[i] ? [{ slug: slugs[i], product: r.data }] : []));
  const products = entries.map((e) => e.product);

  if (slugs.length === 0) {
    return (
      <EmptyState
        icon={GitCompare}
        title={t('compare_empty')}
        action={
          <ButtonCustom asChild variant="outline">
            <Link href={PATH.PRODUCT_PATH_URL.PRODUCT}>{t('browse_products')}</Link>
          </ButtonCustom>
        }
        className="py-16"
      />
    );
  }

  const names = attributeNames(products);
  const valueOf = (p: ProductDetail, name: string) =>
    p.attributes
      .filter((a) => a.name === name)
      .map((a) => a.value)
      .join(', ') || '—';

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 px-4 py-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t('compare_title')}</h1>
        <ButtonCustom variant="outline" size="sm" onClick={clear}>
          {t('clear_compare')}
        </ButtonCustom>
      </div>
      {loading && <Skeleton className="h-64 w-full" />}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] table-fixed border-collapse text-sm">
          <caption className="sr-only">{t('compare_title')}</caption>
          <thead>
            <tr>
              <th scope="col" className="w-40" />
              {entries.map(({ slug, product: p }) => (
                <th key={p.id} scope="col" className="p-2 align-top font-normal">
                  <div className="relative space-y-2">
                    <button type="button" aria-label={t('remove_from_compare')} onClick={() => remove(slug)} className="absolute end-0 top-0 rounded-full bg-background p-1">
                      <X size={14} aria-hidden />
                    </button>
                    <ImageCustom src={p.thumbnail || IMAGE.defaultImage} alt={p.name} width={120} height={120} className="mx-auto aspect-square object-cover" />
                    <Link href={`${PATH.PRODUCT_PATH_URL.PRODUCT_DETAIL}${slug}`} className="line-clamp-2 font-medium hover:underline">
                      {p.name}
                    </Link>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            <tr>
              <th scope="row" className="p-2 text-start font-medium">
                {t('price')}
              </th>
              {products.map((p) => (
                <td key={p.id} className="p-2 text-center font-semibold">
                  {p.price.formatted}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className="p-2 text-start font-medium">
                {t('rating')}
              </th>
              {products.map((p) => (
                <td key={p.id} className="p-2">
                  <div className="flex items-center justify-center gap-1">
                    <StarRating value={p.ratingSummary.average} size={14} />
                    <span className="text-muted-foreground">({p.ratingSummary.count})</span>
                  </div>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className="p-2 text-start font-medium">
                {t('brand')}
              </th>
              {products.map((p) => (
                <td key={p.id} className="p-2 text-center">
                  {p.brandName ?? '—'}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row" className="p-2 text-start font-medium">
                {t('availability')}
              </th>
              {products.map((p) => (
                <td key={p.id} className="p-2 text-center">
                  {p.stock ? t('stock_left', { count: p.stock.available }) : '—'}
                </td>
              ))}
            </tr>
            {names.map((name) => (
              <tr key={name}>
                <th scope="row" className="p-2 text-start font-medium">
                  {name}
                </th>
                {products.map((p) => (
                  <td key={p.id} className="p-2 text-center">
                    {valueOf(p, name)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
