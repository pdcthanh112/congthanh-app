import AppLogo from '@/assets/images/app-logo-removebg.png';
import { ImageCustom } from '@/components/custom';
import { Link } from '@/i18n/routing';
import { FOOTER_CONTACT, FOOTER_PLACEHOLDER_COLUMNS, FOOTER_REPOSITORY_URL, FOOTER_SOCIAL_LINKS, type FooterSocialKey } from '@/utils/constants/footer';
import { INFO_PAGES } from '@/utils/constants/path';
import { Facebook, Github, Globe, Instagram, Linkedin, type LucideIcon, Mail, MapPin, Phone, Twitter } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';

const SOCIAL_ICONS: Record<FooterSocialKey, LucideIcon> = { facebook: Facebook, linkedin: Linkedin, github: Github, instagram: Instagram, twitter: Twitter };

const LINK_CLASS = 'transition-colors hover:text-foreground';

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="mb-5 text-base font-semibold text-foreground">{title}</h2>
      <ul className="space-y-3">{children}</ul>
    </div>
  );
}

function ContactItem({ icon: Icon, href, children }: { icon: LucideIcon; href?: string; children: ReactNode }) {
  const body = (
    <>
      <Icon className="h-4 w-4 shrink-0 text-foreground" aria-hidden />
      <span className="[overflow-wrap:anywhere]">{children}</span>
    </>
  );
  if (!href) return <li className="flex items-center gap-3">{body}</li>;
  return (
    <li>
      <a href={href} className={`flex items-center gap-3 ${LINK_CLASS}`}>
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
    <footer className="border-t bg-surface text-sm text-muted-foreground">
      <div className="mx-auto w-full max-w-7xl px-4">
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 py-12 lg:grid-cols-12 lg:py-16">
          <div className="col-span-2 space-y-6 lg:col-span-5 lg:pe-12">
            <ImageCustom src={AppLogo} alt="CongThanhApp" width={140} className="-ms-4 h-auto w-36 invert dark:invert-0" />
            <p className="max-w-md leading-relaxed">
              {t.rich('about', {
                github: (chunks) => (
                  <a href={FOOTER_REPOSITORY_URL} target="_blank" rel="noopener noreferrer" className="text-foreground underline underline-offset-4 hover:text-primary">
                    {chunks}
                  </a>
                ),
              })}
            </p>
            <div>
              <p className="mb-3 font-medium text-foreground">{t('connect')}</p>
              <ul className="flex flex-wrap gap-2">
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

          {FOOTER_PLACEHOLDER_COLUMNS.map((column) => (
            <div key={column.title} className="lg:col-span-2">
              <FooterColumn title={column.title}>
                {column.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </FooterColumn>
            </div>
          ))}

          <div className="col-span-2 lg:col-span-3">
            <FooterColumn title={t('contact')}>
              <ContactItem icon={MapPin}>{FOOTER_CONTACT.address}</ContactItem>
              <ContactItem icon={Phone} href={FOOTER_CONTACT.phoneHref}>
                <bdi dir="ltr">{FOOTER_CONTACT.phone}</bdi>
              </ContactItem>
              <ContactItem icon={Globe} href={FOOTER_CONTACT.websiteHref}>
                {FOOTER_CONTACT.website}
              </ContactItem>
              <ContactItem icon={Mail} href={`mailto:${FOOTER_CONTACT.email}`}>
                {FOOTER_CONTACT.email}
              </ContactItem>
            </FooterColumn>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t py-6 text-xs lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <p>{t('copyright', { year: currentYear })}</p>
            <p>{t('made_by')}</p>
          </div>
          <nav aria-label={t('policies')}>
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {INFO_PAGES.map((p) => (
                <li key={p}>
                  <Link href={`/info/${p}`} className={LINK_CLASS}>
                    {tInfo(`${p}.title`)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
