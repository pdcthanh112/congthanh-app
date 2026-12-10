import AppLogo from '@/assets/images/app-logo-removebg.png';
import { ImageCustom } from '@/components/custom';
import { Link } from '@/i18n/routing';
import { FOOTER_BACKEND_STACK, FOOTER_CONTACT, FOOTER_FRONTEND_STACK, FOOTER_REPOSITORY_URL, FOOTER_SOCIAL_LINKS, type FooterSocialKey } from '@/utils/constants/footer';
import { INFO_PAGES } from '@/utils/constants/path';
import { Facebook, Github, Globe, Linkedin, type LucideIcon, Mail, MapPin, Phone } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';

const SOCIAL_ICONS: Record<FooterSocialKey, LucideIcon> = { facebook: Facebook, linkedin: Linkedin, github: Github };

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-foreground">{title}</h2>
      {children}
    </div>
  );
}

function ContactItem({ icon: Icon, href, children }: { icon: LucideIcon; href?: string; children: ReactNode }) {
  const body = (
    <>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <span className="[overflow-wrap:anywhere]">{children}</span>
    </>
  );
  if (!href) return <li className="flex items-center gap-3">{body}</li>;
  return (
    <li>
      <a href={href} className="flex items-center gap-3 transition-colors hover:text-foreground">
        {body}
      </a>
    </li>
  );
}

export default async function AppFooter() {
  const t = await getTranslations('footer');
  const tInfo = await getTranslations('info');
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t bg-card text-sm text-muted-foreground">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 md:grid-cols-2 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-4">
          <ImageCustom src={AppLogo} alt="CongThanhApp" width={120} className="h-auto w-28 invert dark:invert-0" />
          <p className="max-w-sm leading-relaxed">
            {t.rich('about', {
              github: (chunks) => (
                <a href={FOOTER_REPOSITORY_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-foreground underline underline-offset-4 hover:text-primary">
                  {chunks}
                </a>
              ),
            })}
          </p>
          <div>
            <p className="mb-3 font-medium text-foreground">{t('connect')}</p>
            <ul className="flex gap-2">
              {FOOTER_SOCIAL_LINKS.map((s) => {
                const Icon = SOCIAL_ICONS[s.key];
                return (
                  <li key={s.key}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.label}
                      className="flex h-10 w-10 items-center justify-center rounded-full border text-foreground transition-colors hover:border-transparent hover:bg-primary hover:text-primary-foreground"
                    >
                      <Icon className="h-4 w-4" aria-hidden />
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 lg:col-span-5">
          <FooterColumn title={t('backend')}>
            <ul className="space-y-2.5">
              {FOOTER_BACKEND_STACK.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </FooterColumn>
          <FooterColumn title={t('frontend')}>
            <ul className="space-y-2.5">
              {FOOTER_FRONTEND_STACK.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </FooterColumn>
        </div>

        <div className="lg:col-span-3">
          <FooterColumn title={t('contact')}>
            <ul className="space-y-3">
              <ContactItem icon={MapPin}>{FOOTER_CONTACT.address}</ContactItem>
              <ContactItem icon={Phone} href={FOOTER_CONTACT.phoneHref}>
                {FOOTER_CONTACT.phone}
              </ContactItem>
              <ContactItem icon={Globe} href={FOOTER_CONTACT.websiteHref}>
                {FOOTER_CONTACT.website}
              </ContactItem>
              <ContactItem icon={Mail} href={`mailto:${FOOTER_CONTACT.email}`}>
                {FOOTER_CONTACT.email}
              </ContactItem>
            </ul>
          </FooterColumn>
        </div>
      </div>

      <div className="border-t">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-5 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>{t('copyright', { year: currentYear })}</p>
          <nav aria-label={t('policies')}>
            <ul className="flex flex-wrap gap-x-4 gap-y-1">
              {INFO_PAGES.map((p) => (
                <li key={p}>
                  <Link href={`/info/${p}`} className="hover:text-foreground hover:underline">
                    {tInfo(`${p}.title`)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <p>{t('made_by')}</p>
        </div>
      </div>
    </footer>
  );
}
