export const NOTIFICATION_CHANNELS = ['IN_APP', 'WEB_PUSH', 'FCM', 'EMAIL', 'SMS'] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

export const CHANNEL_LABELS: Record<NotificationChannel, string> = {
  IN_APP: 'Trong app',
  WEB_PUSH: 'Web push',
  FCM: 'Push mobile',
  EMAIL: 'Email',
  SMS: 'SMS',
};

/** Nhóm thông báo được phép gửi hàng loạt (ADR 0034). */
export const BROADCAST_CATEGORIES = ['PROMOTION', 'SYSTEM'] as const;
export type BroadcastCategory = (typeof BROADCAST_CATEGORIES)[number];

export const BROADCAST_STATUS_LABELS: Partial<Record<string, string>> = {
  SCHEDULED: 'Scheduled',
  EXPANDING: 'Building recipient list',
  SENDING: 'Sending',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export interface Broadcast {
  id: string;
  title: string;
  body: string;
  link: string | null;
  category: string;
  channels: NotificationChannel[];
  audienceKind: 'ALL_USERS' | 'ROLE';
  audienceRole: string | null;
  status: string;
  recipients: number;
  scheduledAt: string;
  createdAt: string;
  createdBy: string;
  completedAt: string | null;
  cancelledAt: string | null;
  progress: { channel: NotificationChannel; sent: number; failed: number; pending: number; skipped: number }[];
}
