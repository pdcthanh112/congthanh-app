'use client';

import { cn } from '@/lib/utils';
import * as React from 'react';
import FieldWrapper, { describedBy, type FieldProps } from './FieldWrapper';
import { fieldControlClass } from './InputCustom';

export interface TextareaCustomProps extends React.ComponentProps<'textarea'>, FieldProps {
  wrapperClassName?: string;
  showCount?: boolean;
}

export default function TextareaCustom({ id, label, hideLabel, hint, error, required, wrapperClassName, className, showCount = false, rows = 4, ...props }: TextareaCustomProps) {
  const autoId = React.useId();
  const fieldId = id ?? autoId;
  const length = String(props.value ?? props.defaultValue ?? '').length;
  const counter = showCount && props.maxLength ? `${length}/${props.maxLength}` : undefined;

  return (
    <FieldWrapper id={fieldId} label={label} hideLabel={hideLabel} hint={hint} error={error} required={required} aside={counter} className={wrapperClassName}>
      <textarea
        {...props}
        id={fieldId}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, { hint, error })}
        className={cn(fieldControlClass, 'resize-y', className)}
      />
    </FieldWrapper>
  );
}
