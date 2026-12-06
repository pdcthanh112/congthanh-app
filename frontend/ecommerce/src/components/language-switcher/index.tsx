'use client';

import React, { useTransition } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Globe } from 'lucide-react';
import { DialogCustom } from '@/components/custom';
import { usePathname, useRouter } from '@/i18n/routing';
import { cn } from '@/lib/utils';
import { localeNames, locales, type Locale } from '@/lib/locales';

/** Đổi ngôn ngữ bằng cách chuyển sang cùng trang với prefix locale mới (giữ query string). */
export default function LanguageSwitcher() {
  const t = useTranslations('language');
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = React.useState(false);

  const change = (next: Locale) => {
    setOpen(false);
    // Đọc query lúc bấm thay vì useSearchParams(): component nằm trong header của mọi trang,
    // dùng useSearchParams sẽ buộc các trang tĩnh phải render phía client.
    const query = Object.fromEntries(new URLSearchParams(window.location.search).entries());
    startTransition(() => router.replace({ pathname, query }, { locale: next }));
  };

  return (
    <DialogCustom
      title={t('choose')}
      description={t('description')}
      open={open}
      onOpenChange={setOpen}
      size="lg"
      trigger={
        <button type="button" className="flex items-center gap-1 font-semibold" aria-label={t('current', { name: localeNames[locale] })} disabled={pending}>
          <Globe size={18} aria-hidden />
          <span className="uppercase">{locale}</span>
        </button>
      }
    >
      <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2 py-2">
        {locales.map((code) => (
          <li key={code}>
            <button
              type="button"
              lang={code}
              aria-current={code === locale ? 'true' : undefined}
              onClick={() => change(code)}
              className={cn('w-full text-start rounded px-3 py-3 hover:bg-muted', code === locale && 'bg-accent font-medium text-accent-foreground')}
            >
              {localeNames[code]}
            </button>
          </li>
        ))}
      </ul>
    </DialogCustom>
  );
}
