import { Label } from '@/components/ui';
import { cn } from '@/lib/utils';
import { ReactNode } from 'react';

export interface FieldProps {
  label?: ReactNode;
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
}

interface FieldWrapperProps extends FieldProps {
  id: string;
  className?: string;
  aside?: ReactNode;
  children: ReactNode;
}

export const describedBy = (id: string, { hint, error }: Pick<FieldProps, 'hint' | 'error'>) =>
  [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(' ') || undefined;

export default function FieldWrapper({ id, label, hideLabel, hint, error, required, aside, className, children }: FieldWrapperProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <Label htmlFor={id} className={cn(hideLabel && 'sr-only')}>
          {label}
          {required && (
            <span className="text-red-500" aria-hidden>
              *
            </span>
          )}
        </Label>
      )}
      {children}
      {(hint || aside) && (
        <div className="flex justify-between gap-2 text-xs text-muted-foreground">
          {hint && <p id={`${id}-hint`}>{hint}</p>}
          {aside && <span className="ms-auto">{aside}</span>}
        </div>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
