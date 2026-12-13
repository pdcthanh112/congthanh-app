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
import { logout } from '@/lib/auth/actions';
import { cn } from '@/lib/utils';
import useAppModalStore from '@/store/useAppModal';
import useHeroSearchStore from '@/store/useHeroSearchStore';
import { PATH } from '@/utils/constants/path';
import { LayoutGrid, LogIn, LogOut, Settings, UserRound } from 'lucide-react';
import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';

const CategoryComponent = dynamic(() => import('@/components/Category/CategoryComponent'), { ssr: false });

const firstLetter = (name?: string | null) => name?.trim().charAt(0).toUpperCase() || '?';

interface AccountMenuItemProps {
  href: string;
  signedIn: boolean;
  children: React.ReactNode;
}

function AccountMenuItem({ href, signedIn, children }: AccountMenuItemProps) {
  const openModalAuth = useAppModalStore((s) => s.openModalAuth);
  if (!signedIn) return <DropdownMenuItem onSelect={openModalAuth}>{children}</DropdownMenuItem>;
  return (
    <DropdownMenuItem asChild>
      <Link href={href}>{children}</Link>
    </DropdownMenuItem>
  );
}

export default function AppHeader() {
  const { user, isAuthenticated } = useAuthenticated();
  const signedIn = isAuthenticated && !!user;
  const openModalAuth = useAppModalStore((s) => s.openModalAuth);
  const t = useTranslations();
  const heroSearchVisible = useHeroSearchStore((s) => s.heroSearchVisible);

  return (
    <header className="sticky top-0 z-40 border-b bg-background px-2 py-2 text-foreground shadow-sm sm:px-4">
      <div className="flex items-center gap-2 sm:gap-4 min-h-16">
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

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" className="flex rounded-full hover:opacity-80" aria-label={t('header.account_menu')}>
                {signedIn ? (
                  <Avatar className="size-8">
                    {user.image && <AvatarImage src={user.image} alt="" />}
                    <AvatarFallback className="bg-primary font-semibold text-primary-foreground">{firstLetter(user.name ?? user.email)}</AvatarFallback>
                  </Avatar>
                ) : (
                  <span className="flex size-8 items-center justify-center rounded-full hover:bg-muted">
                    <UserRound aria-hidden />
                  </span>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              {signedIn && (
                <DropdownMenuLabel className="flex flex-col">
                  <span className="font-medium truncate">{user.name}</span>
                  <span className="text-xs font-normal text-muted-foreground truncate">{user.email}</span>
                </DropdownMenuLabel>
              )}
              <AccountMenuItem href={PATH.MANAGE_PATH_URL.PROFILE} signedIn={signedIn}>
                {t('common.manage_profile')}
              </AccountMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuLabel className="text-xs text-muted-foreground">{t('header.your_shopping')}</DropdownMenuLabel>
                <AccountMenuItem href={PATH.CART_PATH_URL.CART} signedIn={signedIn}>
                  {t('header.view_your_cart')}
                </AccountMenuItem>
                <AccountMenuItem href={PATH.ORDER_PATH_URL.ORDER} signedIn={signedIn}>
                  {t('header.orders')}
                </AccountMenuItem>
                <AccountMenuItem href={PATH.WISHLIST_PATH_URL.WISHLIST} signedIn={signedIn}>
                  {t('header.wishlist')}
                </AccountMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <AccountMenuItem href={PATH.MANAGE_PATH_URL.ADDRESS} signedIn={signedIn}>
                <Settings size={16} aria-hidden />
                {t('header.account')}
              </AccountMenuItem>
              {signedIn ? (
                <DropdownMenuItem onSelect={() => logout()}>
                  <LogOut size={16} aria-hidden />
                  {t('auth.logout')}
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onSelect={openModalAuth}>
                  <LogIn size={16} aria-hidden />
                  {t('auth.login')}
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <SearchComponent className={cn('mt-2 flex md:hidden', heroSearchVisible && 'hidden')} />
    </header>
  );
}
