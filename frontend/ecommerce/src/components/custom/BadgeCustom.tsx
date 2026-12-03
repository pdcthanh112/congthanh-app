import { cn } from '@/lib/utils';
import { cva, type VariantProps } from 'class-variance-authority';
import { ComponentProps } from 'react';

const badgeVariants = cva('inline-flex items-center gap-1 whitespace-nowrap rounded font-medium [&_svg]:size-3', {
  variants: {
    tone: {
      neutral: 'bg-muted text-foreground',
      info: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
      success: 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300',
      warning: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-300',
      danger: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
      accent: 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300',
    },
    size: {
      sm: 'px-1.5 py-0.5 text-[10px]',
      md: 'px-2 py-0.5 text-xs',
    },
  },
  defaultVariants: { tone: 'neutral', size: 'md' },
});

export type BadgeTone = NonNullable<VariantProps<typeof badgeVariants>['tone']>;

export interface BadgeCustomProps extends ComponentProps<'span'>, VariantProps<typeof badgeVariants> {}

export default function BadgeCustom({ tone, size, className, ...props }: BadgeCustomProps) {
  return <span {...props} className={cn(badgeVariants({ tone, size }), className)} />;
}
