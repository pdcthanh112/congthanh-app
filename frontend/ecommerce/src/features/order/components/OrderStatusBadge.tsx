import { useTranslations } from 'next-intl';
import { BadgeCustom } from '@/components/custom';
import { ORDER_STATUS_TONE } from '@/utils/constants/status';

export default function OrderStatusBadge({ status }: { status: string }) {
  const t = useTranslations('order.status');
  return <BadgeCustom tone={ORDER_STATUS_TONE[status] ?? 'neutral'}>{t.has(status) ? t(status) : status}</BadgeCustom>;
}
