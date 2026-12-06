import { Skeleton } from '@/components/ui/skeleton';

export default function CategoryComponentSkeleton() {
  return (
    <div className="flex flex-row h-[30rem]">
      <ul className="list-none w-1/4 space-y-1 border-e p-2">
        {Array.from({ length: 6 }).map((_, id) => (
          <li key={id} className="flex items-center gap-3 p-2">
            <Skeleton className="h-8 w-8 shrink-0 rounded-md" />
            <Skeleton className="h-4 w-full rounded-full" />
          </li>
        ))}
      </ul>

      <div className="grid w-3/4 content-start gap-2 p-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 9 }).map((_, id) => (
          <div key={id} className="flex items-center gap-3 p-2">
            <Skeleton className="h-12 w-12 shrink-0 rounded-lg" />
            <Skeleton className="h-4 w-32 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
