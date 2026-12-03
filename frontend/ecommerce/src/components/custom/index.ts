/**
 * Component custom của app, dựng trên primitive shadcn ở `@/components/ui`. Code tính năng dùng các component ở
 * đây thay vì gọi thẳng primitive, để đổi giao diện toàn app chỉ cần sửa một chỗ. `components/ui` giữ nguyên
 * như shadcn sinh ra (có thể cập nhật bằng CLI shadcn mà không mất tuỳ biến).
 */
export { default as BadgeCustom, type BadgeCustomProps, type BadgeTone } from './BadgeCustom';
export { default as ButtonCustom, type ButtonCustomProps, type ButtonCustomVariant } from './ButtonCustom';
export { default as CardCustom, type CardCustomProps } from './CardCustom';
export { default as DialogCustom, type DialogCustomProps } from './DialogCustom';
export { default as ImageCustom, type ImageCustomProps } from './ImageCustom';
export { default as InputCustom, type InputCustomProps } from './InputCustom';
export { default as PaginationCustom } from './PaginationCustom';
export { default as SelectCustom, type SelectCustomProps, type SelectOption } from './SelectCustom';
export { default as TextareaCustom, type TextareaCustomProps } from './TextareaCustom';
