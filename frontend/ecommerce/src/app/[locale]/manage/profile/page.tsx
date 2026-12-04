import { getServerSession } from 'next-auth';
import { setRequestLocale } from 'next-intl/server';
import ProfileView from '@/features/profile/components/ProfileView';
import { getProfileForPage } from '@/features/profile/server';
import { redirect } from '@/i18n/routing';
import { authOptions } from '@/lib/auth/options';
import type { Locale } from '@/lib/locales';

export default async function ProfilePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  // Middleware đã chặn khách chưa đăng nhập; kiểm tra lại ở server cho chắc.
  const session = await getServerSession(authOptions);
  if (!session?.user)
    return redirect({ href: { pathname: '/auth/login', query: { callbackUrl: `/${locale}/manage/profile` } }, locale });

  const profile = await getProfileForPage(session.user);
  return <ProfileView profile={profile} />;
}
