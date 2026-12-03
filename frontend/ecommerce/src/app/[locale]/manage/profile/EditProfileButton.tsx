'use client';

import { Pencil } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { ButtonCustom } from '@/components/custom';
import { editProfile } from '@/lib/auth/actions';

export default function EditProfileButton() {
  const t = useTranslations('common');
  return (
    <ButtonCustom type="button" variant="outline" size="sm" onClick={() => editProfile()}>
      <Pencil className="h-4 w-4" />
      {t('edit')}
    </ButtonCustom>
  );
}
