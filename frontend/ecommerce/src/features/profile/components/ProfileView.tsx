import React from 'react';
import { BadgeCheck, Mail, MapPin, type LucideIcon } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { formatAddress } from '@/api/addressApi';
import DefaultImage from '@/assets/images/default-image.jpg';
import { ImageCustom } from '@/components/custom';
import type { ProfilePageData } from '@/features/profile/server';
import { Link } from '@/i18n/routing';
import { PATH } from '@/utils/constants/path';
import EditProfileButton from './EditProfileButton';

function InformationField({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-start gap-2">
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <span className="sr-only">{label}</span>
      <span className="break-words">{children}</span>
    </div>
  );
}

/** Trang hồ sơ (Server Component): hiển thị định danh từ Keycloak và địa chỉ giao hàng mặc định. */
export default async function ProfileView({ profile }: { profile: ProfilePageData }) {
  const t = await getTranslations();
  const address = profile.defaultAddress;

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-2">
        <div>
          <h1 className="text-lg font-medium">{t('manage.profile_title')}</h1>
          <p className="opacity-90">{t('manage.profile_subtitle')}</p>
        </div>
        <EditProfileButton />
      </div>
      <div className="my-4 flex flex-col-reverse gap-6 md:flex-row md:justify-between">
        <div className="min-w-0">
          {profile.email && (
            <InformationField icon={Mail} label="Email">
              {profile.email}
            </InformationField>
          )}
          {profile.name && (
            <InformationField icon={BadgeCheck} label={t('manage.name')}>
              {profile.name}
            </InformationField>
          )}
          <InformationField icon={MapPin} label={t('manage.address')}>
            {address ? (
              <>
                {address.fullName} · {address.phoneNumber}
                <br />
                <span className="text-sm text-muted-foreground">{formatAddress(address)}</span>
              </>
            ) : (
              <>
                {t('address.empty')}{' '}
                <Link href={PATH.MANAGE_PATH_URL.ADDRESS} className="text-primary hover:underline">
                  {t('address.add')}
                </Link>
              </>
            )}
          </InformationField>
        </div>
        <ImageCustom
          src={profile.image || DefaultImage}
          alt=""
          width={150}
          height={150}
          className="h-[150px] w-[150px] rounded-full object-cover"
        />
      </div>
    </section>
  );
}
