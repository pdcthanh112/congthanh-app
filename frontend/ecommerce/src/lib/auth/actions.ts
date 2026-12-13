'use client';

import { signIn, signOut } from 'next-auth/react';

export type SocialProvider = 'google' | 'facebook' | 'apple';

const here = () => (typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/');

export const login = (callbackUrl = here(), idp?: SocialProvider) => signIn('keycloak', { callbackUrl }, idp ? { kc_idp_hint: idp } : undefined);

export const register = (callbackUrl = here()) => signIn('keycloak', { callbackUrl }, { prompt: 'create' });

export const changePassword = (callbackUrl = here()) => signIn('keycloak', { callbackUrl }, { kc_action: 'UPDATE_PASSWORD' });

export const logout = () => signOut({ callbackUrl: '/' });

export const editProfile = (callbackUrl = here()) => signIn('keycloak', { callbackUrl }, { kc_action: 'UPDATE_PROFILE' });
