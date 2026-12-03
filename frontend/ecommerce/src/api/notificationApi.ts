import { gql } from '@/graphql/client';
import {
  MarkNotificationsReadMutation,
  MyNotificationPreferencesQuery,
  MyNotificationsQuery,
  RegisterWebPushMutation,
  UnregisterWebPushMutation,
  UpdateNotificationPreferencesMutation,
} from '@/graphql/documents';
import type { Notification, NotificationPreferences, QuietHours, SettingInput, WebPushInput } from '@/graphql/types';

export const getMyNotifications = async (): Promise<{ items: Notification[]; unread: number }> => {
  const { myNotifications, unreadNotificationCount } = await gql(MyNotificationsQuery, { page: 1, size: 50 });
  return { items: myNotifications.items, unread: unreadNotificationCount };
};

export const markNotificationRead = async (id: string) =>
  (await gql(MarkNotificationsReadMutation, { ids: [id] })).markNotificationsRead;

export const markAllNotificationsRead = async () =>
  (await gql(MarkNotificationsReadMutation, { ids: null })).markNotificationsRead;

export const getNotificationPreferences = async (): Promise<NotificationPreferences> =>
  (await gql(MyNotificationPreferencesQuery)).myNotificationPreferences;

export const updateNotificationPreferences = async (
  settings: SettingInput[],
  quietHours: QuietHours | null
): Promise<NotificationPreferences> =>
  (await gql(UpdateNotificationPreferencesMutation, { settings, quietHours, clearQuietHours: quietHours === null }))
    .updateNotificationPreferences;

export const registerWebPush = async (subscription: WebPushInput): Promise<boolean> =>
  (await gql(RegisterWebPushMutation, { subscription })).registerWebPush;

export const unregisterWebPush = async (endpoint: string): Promise<boolean> =>
  (await gql(UnregisterWebPushMutation, { endpoint })).unregisterDevice;
