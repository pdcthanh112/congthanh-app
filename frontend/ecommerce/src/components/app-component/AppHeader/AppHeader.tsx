'use client';

import AppLogo from '@/assets/images/app-logo-removebg.png';
import { ImageCustom } from '@/components/custom';
import LanguageSwitcher from '@/components/language-switcher';
import SearchComponent from '@/components/Search/SearchComponent';
import { ThemeToggle } from '@/components/Theme/ThemeToggle';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui';
import CartPopover from '@/features/cart/component/CartPopover';
import MessageLink from '@/features/message/MessageLink';
import NotificationPopover from '@/features/notification/NotificationPopover';
import { useAuthenticated } from '@/hooks/auth/useAuthenticated';
import { Link } from '@/i18n/routing';
import { login, logout, register } from '@/lib/auth/actions';
import { cn } from '@/lib/utils';
import useHeroSearchStore from '@/store/useHeroSearchStore';
import { PATH } from '@/utils/constants/path';
import { ChevronDown, LayoutGrid, LogOut, Settings } from 'lucide-react';
import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';

const CategoryComponent = dynamic(() => import('@/components/Category/CategoryComponent'), { ssr: false });

const initials = (name?: string | null) =>
  (name ?? '?')
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

export default function AppHeader() {
  const { user, isAuthenticated } = useAuthenticated();
  const t = useTranslations();
  // Trang chủ có khung tìm kiếm lớn dưới banner; header chỉ hiện ô tìm kiếm khi khung đó đã cuộn khuất.
  const heroSearchVisible = useHeroSearchStore((s) => s.heroSearchVisible);

  return (
    <header className="sticky top-0 z-40 border-b bg-background px-2 py-2 text-foreground shadow-sm sm:px-4">
      <div className="flex items-center gap-2 sm:gap-4 min-h-16">
        {/* Logo vẽ nét trắng cho nền tối; nền header sáng thì đảo màu. */}
        <Link href={PATH.HOME} className="shrink-0">
          <ImageCustom src={AppLogo} alt="CongThanhApp" width={100} className="h-auto w-16 invert sm:w-24 dark:invert-0" priority />
        </Link>

        <Popover>
          <PopoverTrigger asChild>
            <button type="button" className="hidden sm:flex p-1.5 rounded-full hover:bg-muted" aria-label={t('header.categories')}>
              <LayoutGrid aria-hidden />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-[min(80rem,calc(100vw-2rem))] p-0" align="start">
            <CategoryComponent />
          </PopoverContent>
        </Popover>

        <SearchComponent className={cn('mx-auto hidden max-w-2xl transition-[opacity,visibility] duration-200 md:flex', heroSearchVisible && 'invisible opacity-0')} />

        <div className="ms-auto flex items-center text-xs gap-4 sm:gap-5 whitespace-nowrap">
          <LanguageSwitcher />
          <CartPopover />
          <ThemeToggle />
          <NotificationPopover />
          <MessageLink />

          {isAuthenticated && user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" className="flex items-center gap-1 rounded-full border px-1 py-1 pe-2 hover:bg-muted" aria-label={t('header.account_menu')}>
                  <Avatar className="size-8">
                    {user.image && <AvatarImage src={user.image} alt="" />}
                    <AvatarFallback>{initials(user.name)}</AvatarFallback>
                  </Avatar>
                  <ChevronDown size={16} aria-hidden />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72">
                <DropdownMenuLabel className="flex flex-col">
                  <span className="font-medium truncate">{user.name}</span>
                  <span className="text-xs font-normal text-muted-foreground truncate">{user.email}</span>
                </DropdownMenuLabel>
                <DropdownMenuItem asChild>
                  <Link href={PATH.MANAGE_PATH_URL.PROFILE}>{t('common.manage_profile')}</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="text-xs text-muted-foreground">{t('header.your_shopping')}</DropdownMenuLabel>
                  <DropdownMenuItem asChild>
                    <Link href={PATH.CART_PATH_URL.CART}>{t('header.view_your_cart')}</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href={PATH.ORDER_PATH_URL.ORDER}>{t('header.orders')}</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href={PATH.WISHLIST_PATH_URL.WISHLIST}>{t('header.wishlist')}</Link>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href={PATH.MANAGE_PATH_URL.ADDRESS}>
                    <Settings size={16} aria-hidden />
                    {t('header.account')}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => logout()}>
                  <LogOut size={16} aria-hidden />
                  {t('auth.logout')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex flex-col">
              <span className="hidden sm:inline">{t('common.welcome')}</span>
              <span className="font-semibold md:text-sm">
                {t.rich('header.login_or_register', {
                  login: () => (
                    <button type="button" className="hover:underline" onClick={() => login()}>
                      {t('auth.login')}
                    </button>
                  ),
                  register: () => (
                    <button type="button" className="hover:underline" onClick={() => register()}>
                      {t('auth.register')}
                    </button>
                  ),
                })}
              </span>
            </div>
          )}
        </div>
      </div>

      <SearchComponent className={cn('mt-2 flex md:hidden', heroSearchVisible && 'hidden')} />
    </header>
  );
}
