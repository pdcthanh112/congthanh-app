import { Skeleton } from '@/components/ui';

const ROWS = 4;
const CARDS = 10;

interface PageSkeletonProps {
  variant?: 'list' | 'grid' | 'detail';
}

export default function PageSkeleton({ variant = 'list' }: PageSkeletonProps) {
  return (
    <div className="mx-auto my-6 w-full max-w-6xl space-y-4 px-4" aria-busy>
      <Skeleton className="h-8 w-1/3" />
      {variant === 'grid' && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: CARDS }, (_, i) => (
            <Skeleton key={i} className="aspect-[3/4] w-full" />
          ))}
        </div>
      )}
      {variant === 'list' && Array.from({ length: ROWS }, (_, i) => <Skeleton key={i} className="h-20 w-full" />)}
      {variant === 'detail' && (
        <>
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-24 w-full" />
        </>
      )}
    </div>
  );
}
