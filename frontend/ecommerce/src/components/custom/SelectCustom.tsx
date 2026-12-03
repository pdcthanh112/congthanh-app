'use client';

import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import FieldWrapper, { describedBy, type FieldProps } from './FieldWrapper';
import { fieldControlClass } from './InputCustom';

export type SelectOption<T extends string = string> = { value: T; label: string; disabled?: boolean };

export interface SelectCustomProps<T extends string = string>
  extends Omit<React.ComponentProps<'select'>, 'value' | 'defaultValue'>, FieldProps {
  options: readonly SelectOption<T>[];
  value?: T;
  defaultValue?: T;
  /** Trả thẳng giá trị đã chọn (đúng kiểu T), không cần đọc e.target.value. onChange gốc vẫn được gọi (react-hook-form register). */
  onValueChange?: (value: T) => void;
  /** Dòng đầu không chọn gì (value rỗng). */
  placeholder?: string;
  wrapperClassName?: string;
}

/**
 * Hộp chọn chuẩn của app dùng select gốc của trình duyệt (bàn phím, mobile, trình đọc màn hình chạy sẵn),
 * trang trí cùng kiểu Input của shadcn.
 */
export default function SelectCustom<T extends string = string>({
  id,
  label,
  hideLabel,
  hint,
  error,
  required,
  options,
  onValueChange,
  onChange,
  placeholder,
  wrapperClassName,
  className,
  ...props
}: SelectCustomProps<T>) {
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
      <div className="relative">
        <select
          {...props}
          id={fieldId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fieldId, { hint, error })}
          onChange={(e) => {
            onChange?.(e);
            onValueChange?.(e.target.value as T);
          }}
          className={cn(fieldControlClass, 'appearance-none pe-8', className)}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute end-2.5 top-1/2 size-4 -translate-y-1/2 opacity-50"
          aria-hidden
        />
      </div>
    </FieldWrapper>
  );
}
