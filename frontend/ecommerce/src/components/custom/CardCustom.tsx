import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui';
import { cn } from '@/lib/utils';
import { ComponentProps, ReactNode } from 'react';

export interface CardCustomProps extends Omit<ComponentProps<typeof Card>, 'title'> {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  footer?: ReactNode;
  titleAs?: 'h1' | 'h2' | 'h3';
  contentClassName?: string;
}

export default function CardCustom({ title, description, action, footer, titleAs: Heading = 'h2', className, contentClassName, children, ...props }: CardCustomProps) {
  const hasHeader = Boolean(title || description || action);
  return (
    <Card {...props} className={className}>
      {hasHeader && (
        <CardHeader>
          {title && (
            <CardTitle>
              <Heading className="text-lg font-semibold">{title}</Heading>
            </CardTitle>
          )}
          {description && <CardDescription>{description}</CardDescription>}
          {action && <CardAction>{action}</CardAction>}
        </CardHeader>
      )}
      <CardContent className={cn(contentClassName)}>{children}</CardContent>
      {footer && <CardFooter>{footer}</CardFooter>}
    </Card>
  );
}
