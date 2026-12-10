'use client';

import { setConsent } from '@/api/privacyApi';
import { ButtonCustom } from '@/components/custom';
import { Link } from '@/i18n/routing';
import { COOKIE_CONSENT_PURPOSES } from '@/utils/constants/enum';
import { STATIC_PAGES } from '@/utils/constants/path';
import { useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { useEffect, useSyncExternalStore } from 'react';

export const COOKIE_CONSENT_STORAGE_KEY = 'cookie-consent';

type Choice = 'accepted' | 'rejected';

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const readChoice = (): Choice | null => {
  const v = localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
  return v === 'accepted' || v === 'rejected' ? v : null;
};

const serverChoice = (): Choice | null => 'rejected';

const SYNCED_KEY = `${COOKIE_CONSENT_STORAGE_KEY}-synced`;

export default function CookieConsent() {
  const t = useTranslations('cookie');
  const { status } = useSession();
  const choice = useSyncExternalStore(subscribe, readChoice, serverChoice);

  useEffect(() => {
    if (status !== 'authenticated' || !choice || localStorage.getItem(SYNCED_KEY) === choice) return;
    const granted = choice === 'accepted';
    Promise.all(COOKIE_CONSENT_PURPOSES.map((p) => setConsent(p, granted, 'BANNER')))
      .then(() => localStorage.setItem(SYNCED_KEY, choice))
      .catch((e: unknown) => console.warn('cookie consent was not synced', e));
  }, [status, choice]);

  if (choice) return null;

  const handleChoose = (next: Choice) => {
    localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, next);
    listeners.forEach((fn) => fn());
  };

  return (
    <section role="region" aria-label={t('title')} className="fixed inset-x-0 bottom-0 z-50 border-t bg-background p-4 shadow-lg">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 sm:flex-row sm:items-center">
        <p className="flex-1 text-sm">
          {t('message')}{' '}
          <Link href={STATIC_PAGES.PRIVACY_POLICY} className="underline">
            {t('learn_more')}
          </Link>
        </p>
        <div className="flex gap-2">
          <ButtonCustom variant="outline" onClick={() => handleChoose('rejected')}>
            {t('reject')}
          </ButtonCustom>
          <ButtonCustom onClick={() => handleChoose('accepted')}>{t('accept')}</ButtonCustom>
        </div>
      </div>
    </section>
  );
}
