'use client';

import { getProductById } from '@/api/productApi';
import { Skeleton } from '@/components/ui';
import { Link } from '@/i18n/routing';
import { PRODUCT_KEY } from '@/utils/constants/queryKey';
import { useQuery } from '@tanstack/react-query';

export default function SubscriptionLineName({ productId }: { productId: string }) {
  const { data, isPending, isError } = useQuery({
    queryKey: [PRODUCT_KEY, 'by-id', productId],
    queryFn: () => getProductById(productId),
    staleTime: 5 * 60_000,
  });
  if (isPending) return <Skeleton className="inline-block h-4 w-40" />;
  if (isError) return <span>{productId}</span>;
  return (
    <Link href={`/product/${data.slug}`} className="hover:underline">
      {data.name}
    </Link>
  );
}
