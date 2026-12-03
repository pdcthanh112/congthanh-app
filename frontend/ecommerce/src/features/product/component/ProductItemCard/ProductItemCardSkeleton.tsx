import { CardCustom } from '@/components/custom';
import { Skeleton } from '@/components/ui';

export default function ProductItemCardSkeleton() {
  return (
    <CardCustom className="p-3" contentClassName="flex flex-col gap-3 p-0" aria-hidden>
      <Skeleton className="aspect-square w-full" />
      <Skeleton className="h-5 w-full" />
      <Skeleton className="ms-auto h-6 w-1/3" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-9 w-full" />
    </CardCustom>
  );
}
