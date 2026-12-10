import type { ConsentPurpose, ConsentSource, PrivacyRequestType } from '@/utils/constants/enum';

export type Consent = {
  purpose: ConsentPurpose;
  granted: boolean;
  source: ConsentSource | 'DEFAULT';
  policyVersion?: string;
};

export type PrivacyRequest = {
  id: string;
  type: PrivacyRequestType;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'PARTIALLY_COMPLETED' | 'REJECTED';
  dueAt: string;
  extended: boolean;
  createdAt: string;
  completedAt?: string;
};
