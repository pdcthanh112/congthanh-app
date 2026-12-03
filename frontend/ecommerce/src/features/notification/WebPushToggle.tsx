'use client';

import { registerWebPush, unregisterWebPush } from '@/api/notificationApi';
import { ButtonCustom } from '@/components/custom';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { currentPushSubscription, isWebPushSupported, subscribePush, unsubscribePush } from './webPush';

export default function WebPushToggle() {
  const t = useTranslations('notification.settings');
  const errorMessage = useErrorMessage();
  const [supported, setSupported] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isWebPushSupported()) return;
    currentPushSubscription()
      .then((sub) => setEnabled(Boolean(sub)))
      .catch(() => setEnabled(false))
      .finally(() => setSupported(true));
  }, []);

  if (!supported) return null;

  const handleToggle = async () => {
    setBusy(true);
    try {
      if (enabled) {
        const endpoint = await unsubscribePush();
        if (endpoint) await unregisterWebPush(endpoint);
        setEnabled(false);
        return;
      }
      const sub = await subscribePush();
      if (!sub) {
        toast.warn(t('push_denied'));
        return;
      }
      await registerWebPush(sub);
      setEnabled(true);
      toast.success(t('push_enabled'));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded border p-3">
      <div>
        <p className="font-medium">{t('push_title')}</p>
        <p className="text-sm text-muted-foreground">{t('push_description')}</p>
      </div>
      <ButtonCustom type="button" variant={enabled ? 'outline' : 'default'} disabled={busy} onClick={handleToggle}>
        {t(enabled ? 'push_disable' : 'push_enable')}
      </ButtonCustom>
    </div>
  );
}
