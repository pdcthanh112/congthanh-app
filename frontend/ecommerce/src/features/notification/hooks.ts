'use client';

import { getMyNotifications, getNotificationPreferences, markAllNotificationsRead, markNotificationRead, updateNotificationPreferences } from '@/api/notificationApi';
import type { QuietHours, SettingInput } from '@/graphql/types';
import { NOTIFICATION_KEY } from '@/utils/constants/queryKey';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';

export const useMyNotifications = () => {
  const { status } = useSession();
  return useQuery({
    queryKey: [NOTIFICATION_KEY],
    queryFn: getMyNotifications,
    enabled: status === 'authenticated',
    refetchInterval: 60_000,
  });
};

export const useMarkNotificationRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [NOTIFICATION_KEY] }),
  });
};

export const useMarkAllNotificationsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => markAllNotificationsRead(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [NOTIFICATION_KEY] }),
  });
};

export const useNotificationPreferences = () => useQuery({ queryKey: [NOTIFICATION_KEY, 'preferences'], queryFn: getNotificationPreferences });

export const useUpdateNotificationPreferences = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ settings, quietHours }: { settings: SettingInput[]; quietHours: QuietHours | null }) => updateNotificationPreferences(settings, quietHours),
    onSuccess: (prefs) => queryClient.setQueryData([NOTIFICATION_KEY, 'preferences'], prefs),
  });
};
