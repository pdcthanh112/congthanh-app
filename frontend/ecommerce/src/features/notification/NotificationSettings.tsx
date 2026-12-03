'use client';

import QueryError from '@/components/common/QueryError';
import { ButtonCustom, InputCustom } from '@/components/custom';
import { Checkbox, Label, Skeleton } from '@/components/ui';
import type { NotificationCategory, NotificationChannel, NotificationSetting, QuietHours } from '@/graphql/types';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'react-toastify';
import { useNotificationPreferences, useUpdateNotificationPreferences } from './hooks';
import WebPushToggle from './WebPushToggle';

const keyOf = (category: NotificationCategory, channel: NotificationChannel) => `${category}:${channel}`;

export default function NotificationSettings() {
  const t = useTranslations('notification.settings');
  const errorMessage = useErrorMessage();
  const { data, isPending, isError, refetch } = useNotificationPreferences();
  const update = useUpdateNotificationPreferences();

  const [changes, setChanges] = useState<Record<string, boolean>>({});
  const [quiet, setQuiet] = useState<QuietHours | null | undefined>(undefined);

  if (isPending)
    return (
      <div className="space-y-2" aria-busy>
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    );
  if (isError) return <QueryError onRetry={() => refetch()} />;

  const categories = [...new Set(data.settings.map((s) => s.category))];
  const channels = [...new Set(data.settings.map((s) => s.channel))];
  const settingByKey = new Map<string, NotificationSetting>(data.settings.map((s) => [keyOf(s.category, s.channel), s]));
  const quietHours = quiet === undefined ? data.quietHours : quiet;
  const dirty = Object.keys(changes).length > 0 || quiet !== undefined;

  const isEnabled = (s: NotificationSetting) => changes[keyOf(s.category, s.channel)] ?? s.enabled;

  const handleSave = () => {
    const settings = Object.entries(changes).map(([key, enabled]) => {
      const s = settingByKey.get(key)!;
      return { category: s.category, channel: s.channel, enabled };
    });
    update.mutate(
      { settings, quietHours },
      {
        onSuccess: () => {
          setChanges({});
          setQuiet(undefined);
          toast.success(t('saved'));
        },
        onError: (e) => toast.error(errorMessage(e)),
      }
    );
  };

  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return (
    <div className="space-y-6">
      <WebPushToggle />

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">{t('table_caption')}</caption>
          <thead>
            <tr>
              <th scope="col" className="py-2 text-start">
                {t('category')}
              </th>
              {channels.map((ch) => (
                <th key={ch} scope="col" className="px-2 py-2 text-center">
                  {t(`channel.${ch}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {categories.map((cat) => (
              <tr key={cat}>
                <th scope="row" className="py-2 text-start font-normal">
                  {t(`category_name.${cat}`)}
                </th>
                {channels.map((ch) => {
                  const s = settingByKey.get(keyOf(cat, ch));
                  return (
                    <td key={ch} className="px-2 py-2 text-center">
                      {s && (
                        <Checkbox
                          checked={isEnabled(s)}
                          disabled={!s.editable}
                          aria-label={`${t(`category_name.${cat}`)} – ${t(`channel.${ch}`)}`}
                          onCheckedChange={(v) => setChanges((c) => ({ ...c, [keyOf(cat, ch)]: v === true }))}
                        />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-1 text-xs text-muted-foreground">{t('locked_hint')}</p>
      </div>

      <fieldset className="space-y-2">
        <legend className="font-medium">{t('quiet_hours')}</legend>
        <div className="flex items-center gap-2">
          <Checkbox id="quiet-enabled" checked={quietHours !== null} onCheckedChange={(v) => setQuiet(v === true ? { start: '22:00', end: '07:00', timezone } : null)} />
          <Label htmlFor="quiet-enabled" className="font-normal">
            {t('quiet_hours_enable')}
          </Label>
        </div>
        {quietHours && (
          <div className="flex flex-wrap items-end gap-3">
            <InputCustom
              id="quiet-start"
              label={t('from')}
              type="time"
              wrapperClassName="w-32"
              value={quietHours.start}
              onChange={(e) => setQuiet({ ...quietHours, start: e.target.value })}
            />
            <InputCustom
              id="quiet-end"
              label={t('to')}
              type="time"
              wrapperClassName="w-32"
              value={quietHours.end}
              onChange={(e) => setQuiet({ ...quietHours, end: e.target.value })}
            />
            <span className="text-sm text-muted-foreground">{quietHours.timezone}</span>
          </div>
        )}
      </fieldset>

      <ButtonCustom type="button" disabled={!dirty || update.isPending} onClick={handleSave}>
        {t('save')}
      </ButtonCustom>
    </div>
  );
}
