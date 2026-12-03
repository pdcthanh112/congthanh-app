'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import ButtonCustom, { type ButtonCustomVariant } from './ButtonCustom';

const SIZES = { sm: 'sm:max-w-sm', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl' } as const;

export interface DialogCustomProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Phần tử mở hộp (nên là nút); bỏ trống khi điều khiển bằng open/onOpenChange. */
  trigger?: React.ReactElement;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  size?: keyof typeof SIZES;
  /** Có onConfirm thì hiện chân hộp với nút huỷ và nút xác nhận. */
  onConfirm?: () => void;
  confirmLabel?: React.ReactNode;
  cancelLabel?: React.ReactNode;
  confirmVariant?: ButtonCustomVariant;
  /** Nút xác nhận đang chờ: khoá nút và hiện vòng xoay. */
  confirmLoading?: boolean;
  confirmDisabled?: boolean;
  /** Chân hộp tự dựng, thay cho cặp nút mặc định. */
  footer?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Hộp thoại chuẩn của app, bọc Dialog của shadcn (focus trap, Esc, aria sẵn). Dùng được cả kiểu tự quản
 * (chỉ truyền trigger) lẫn kiểu điều khiển (open + onOpenChange) khi cần đóng sau khi gọi API thành công.
 */
export default function DialogCustom({
  title,
  description,
  trigger,
  open,
  onOpenChange,
  size = 'md',
  onConfirm,
  confirmLabel,
  cancelLabel,
  confirmVariant = 'default',
  confirmLoading = false,
  confirmDisabled = false,
  footer,
  className,
  children,
}: DialogCustomProps) {
  const t = useTranslations('common');
  const [innerOpen, setInnerOpen] = React.useState(false);
  const controlled = open !== undefined;
  const isOpen = controlled ? open : innerOpen;
  const setOpen = (next: boolean) => {
    if (!controlled) setInnerOpen(next);
    onOpenChange?.(next);
  };

  const defaultFooter = onConfirm && (
    <DialogFooter>
      <ButtonCustom variant="ghost" onClick={() => setOpen(false)}>
        {cancelLabel ?? t('cancel')}
      </ButtonCustom>
      <ButtonCustom variant={confirmVariant} loading={confirmLoading} disabled={confirmDisabled} onClick={onConfirm}>
        {confirmLabel ?? t('confirm')}
      </ButtonCustom>
    </DialogFooter>
  );

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className={cn(SIZES[size], className)}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
        {footer ?? defaultFooter}
      </DialogContent>
    </Dialog>
  );
}
