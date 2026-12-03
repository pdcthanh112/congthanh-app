import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';
import * as React from 'react';

type BaseProps = React.ComponentProps<typeof Button>;
export type ButtonCustomVariant = NonNullable<BaseProps['variant']>;

export interface ButtonCustomProps extends BaseProps {
  loading?: boolean;
  icon?: React.ReactNode;
}

export default function ButtonCustom({
  variant = 'default',
  loading = false,
  icon,
  disabled,
  className,
  children,
  type = 'button',
  asChild,
  ...props
}: ButtonCustomProps) {
  // asChild giao toàn bộ nội dung cho phần tử con (Link...), nên không chèn icon/vòng xoay.
  const content = asChild ? (
    children
  ) : (
    <>
      {loading ? <Loader2 className="animate-spin" aria-hidden /> : icon}
      {children}
    </>
  );

  return (
    <Button
      {...props}
      asChild={asChild}
      type={asChild ? undefined : type}
      variant={variant}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(className)}
    >
      {content}
    </Button>
  );
}
