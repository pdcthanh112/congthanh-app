import React from 'react';
import { getTranslations } from 'next-intl/server';
import BreadcrumbComponent from '@/components/Breadcrumb';
import type { ProductDetail as ProductDetailData } from '@/graphql/types';
import { Breadcrumb } from '@/models/types';
import ProductDetail from './product-detail';
import ReviewProduct from './product-detail/ReviewProduct';
import RelatedProduct from './RelatedProduct';

interface ProductDetailViewProps {
  product: ProductDetailData;
  /** Id biến thể chọn sẵn (từ query `pvid`), null khi không có. */
  pvid: string | null;
}

/** Trang chi tiết sản phẩm (Server Component): ghép breadcrumb, khối mua hàng, đánh giá và sản phẩm liên quan. */
export default async function ProductDetailView({ product, pvid }: ProductDetailViewProps) {
  const t = await getTranslations();

  const crumb: Breadcrumb[] = [
    { pageName: t('common.home'), url: '/home' },
    { pageName: t('common.product'), url: '/product' },
    { pageName: product.name, url: '' },
  ];

  return (
    <React.Fragment>
      <BreadcrumbComponent items={crumb} />
      <ProductDetail product={product} pvid={pvid} />
      <section className="w-full max-w-6xl mx-auto px-4 my-3">
        <div className="bg-white p-5">
          <h2 className="bg-yellow-100 px-2 py-1 rounded-sm uppercase">{t('product.product_review')}</h2>
          <ReviewProduct productId={product.id} ratingSummary={product.ratingSummary} />
        </div>
      </section>
      <RelatedProduct productId={product.id} />
    </React.Fragment>
  );
}
