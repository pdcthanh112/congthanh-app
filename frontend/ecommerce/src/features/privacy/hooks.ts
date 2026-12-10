'use client';

import { getMyConsents, getMyPrivacyRequests, openPrivacyRequest, setConsent } from '@/api/privacyApi';
import type { ConsentPurpose, ConsentSource, PrivacyRequestType } from '@/utils/constants/enum';
import { PRIVACY_KEY } from '@/utils/constants/queryKey';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export const useMyConsents = () =>
  useQuery({
    queryKey: [PRIVACY_KEY, 'consents'],
    queryFn: getMyConsents,
  });

export const useSetConsent = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ purpose, granted, source }: { purpose: ConsentPurpose; granted: boolean; source: ConsentSource }) => setConsent(purpose, granted, source),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [PRIVACY_KEY, 'consents'] }),
  });
};

export const useMyPrivacyRequests = () =>
  useQuery({
    queryKey: [PRIVACY_KEY, 'requests'],
    queryFn: getMyPrivacyRequests,
  });

export const useOpenPrivacyRequest = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ type, email }: { type: PrivacyRequestType; email: string }) => openPrivacyRequest(type, email),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [PRIVACY_KEY, 'requests'] }),
  });
};
