'use client';

import { getAllCategoryJson } from '@/api/categoryApi';
import { ImageCustom } from '@/components/custom';
import { Link } from '@/i18n/routing';
import { cn } from '@/lib/utils';
import type { Category } from '@/models/types';
import { IMAGE } from '@/utils/constants/path';
import { CATEGORY_KEY } from '@/utils/constants/queryKey';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import CategoryComponentSkeleton from './CategoryComponentSkeleton';

type Tree = Extract<Category, { children: unknown }>;

const THUMB_SIZE = { sm: 'h-8 w-8 rounded-md', md: 'h-12 w-12 rounded-lg' } as const;

/** Ảnh vuông bo góc bên trái tên danh mục; thiếu ảnh thì dùng ảnh mặc định. */
function CategoryThumb({ src, size }: { src: string | null; size: keyof typeof THUMB_SIZE }) {
  return (
    <span className={cn('relative shrink-0 overflow-hidden bg-muted', THUMB_SIZE[size])}>
      <ImageCustom src={src || IMAGE.defaultImage} alt="" fill sizes="48px" className="object-cover" />
    </span>
  );
}

export default function CategoryComponent() {
  const { data: categoryData, isLoading } = useQuery({
    queryKey: [CATEGORY_KEY],
    queryFn: async () => (await getAllCategoryJson()).data as Tree[],
  });
  const [selected, setSelected] = useState<Tree | null>(null);

  if (isLoading) return <CategoryComponentSkeleton />;
  const current = selected ?? categoryData?.[0] ?? null;

  return (
    <div className="flex flex-col sm:flex-row max-h-[70vh] sm:h-[30rem]">
      <ul className="list-none space-y-1 overflow-y-auto border-b p-2 sm:w-1/4 sm:border-e sm:border-b-0">
        {categoryData?.map((category) => (
          <li key={category.id}>
            <Link
              href={`/category/${category.slug}`}
              onMouseEnter={() => setSelected(category)}
              onFocus={() => setSelected(category)}
              className={cn('flex items-center gap-3 rounded-lg p-2 hover:bg-muted', current?.id === category.id && 'bg-accent font-medium text-accent-foreground')}
            >
              <CategoryThumb src={category.image} size="sm" />
              <span className="truncate">{category.name}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="grid content-start gap-2 overflow-y-auto p-3 sm:w-3/4 sm:grid-cols-2 lg:grid-cols-3">
        {current?.children.map((child) => (
          <div key={child.id} className="flex flex-col">
            <Link href={`/category/${current.slug}/${child.slug}`} className="flex items-center gap-3 rounded-lg p-2 font-medium hover:bg-muted">
              <CategoryThumb src={child.image} size="md" />
              <span className="line-clamp-2">{child.name}</span>
            </Link>
            {child.children?.map((item) => (
              <Link key={item.id} href={`/category/${current.slug}/${child.slug}/${item.slug}`} className="ms-16 w-fit text-sm text-muted-foreground hover:underline">
                {item.name}
              </Link>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
