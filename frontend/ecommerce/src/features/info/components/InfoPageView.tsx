import { Link } from '@/i18n/routing';
import { FOOTER_CONTACT } from '@/utils/constants/footer';
import { INFO_PAGES, PATH, type InfoPage } from '@/utils/constants/path';
import { getTranslations } from 'next-intl/server';

type Section = { heading: string; body: string };

export default async function InfoPageView({ page }: { page: InfoPage }) {
  const t = await getTranslations('info');
  const sections = t.raw(`${page}.sections`) as Section[];

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 md:grid-cols-[14rem_1fr]">
      <nav aria-label={t('nav_label')}>
        <ul className="space-y-1 text-sm">
          {INFO_PAGES.map((p) => (
            <li key={p}>
              <Link href={`/info/${p}`} aria-current={p === page ? 'page' : undefined} className={p === page ? 'font-medium text-primary' : 'hover:underline'}>
                {t(`${p}.title`)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <article className="space-y-6">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold">{t(`${page}.title`)}</h1>
          <p className="text-muted-foreground">{t(`${page}.intro`)}</p>
          {page !== 'about' && page !== 'faq' && page !== 'contact' && <p className="text-xs text-muted-foreground">{t('updated_at', { date: t('last_updated') })}</p>}
        </header>
        {sections.map((s) => (
          <section key={s.heading} className="space-y-1">
            <h2 className="text-lg font-medium">{s.heading}</h2>
            <p className="whitespace-pre-line leading-relaxed">{s.body}</p>
          </section>
        ))}
        {page === 'contact' && (
          <section className="space-y-2">
            <ul className="space-y-1">
              <li>{FOOTER_CONTACT.address}</li>
              <li>
                <a href={FOOTER_CONTACT.phoneHref} className="underline">
                  {FOOTER_CONTACT.phone}
                </a>
              </li>
              <li>
                <a href={`mailto:${FOOTER_CONTACT.email}`} className="underline">
                  {FOOTER_CONTACT.email}
                </a>
              </li>
            </ul>
            <Link href={PATH.MESSAGE_PATH_URL.INBOX} className="inline-block underline">
              {t('contact.chat_with_support')}
            </Link>
          </section>
        )}
      </article>
    </div>
  );
}
