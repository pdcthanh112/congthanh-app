'use client';

import { Input } from '@/components/ui';
import { cn } from '@/lib/utils';
import * as React from 'react';
import FieldWrapper, { describedBy, type FieldProps } from './FieldWrapper';

export interface InputCustomProps extends Omit<React.ComponentProps<typeof Input>, 'size'>, FieldProps {
  wrapperClassName?: string;
}

export default function InputCustom({
  id,
  label,
  hideLabel,
  hint,
  error,
  required,
  wrapperClassName,
  className,
  ...props
}: InputCustomProps) {
  const autoId = React.useId();
  const fieldId = id ?? autoId;
  return (
    <FieldWrapper
      id={fieldId}
      label={label}
      hideLabel={hideLabel}
      hint={hint}
      error={error}
      required={required}
      className={wrapperClassName}
    >
      <Input
        {...props}
        id={fieldId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, { hint, error })}
        className={className}
      />
    </FieldWrapper>
  );
}

export const fieldControlClass = cn(
  'w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs outline-none transition-[color,box-shadow] md:text-sm',
  'placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30',
  'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
  'aria-invalid:border-destructive aria-invalid:ring-destructive/20'
);
