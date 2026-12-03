'use client';

import { ButtonCustom, InputCustom, SelectCustom } from '@/components/custom';
import { Checkbox, Form, FormControl, FormField, FormItem, FormLabel } from '@/components/ui';
import type { AddressInput, AddressLabel, ShippingAddress } from '@/graphql/types';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import React from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const LABELS: AddressLabel[] = ['HOME', 'OFFICE', 'OTHER'];

const schema = (t: (key: string) => string) =>
  z.object({
    fullName: z.string().trim().min(1, t('validation.required')),
    phoneNumber: z
      .string()
      .trim()
      .regex(/^\+?[0-9 ]{8,15}$/, t('validation.phone')),
    addressLine: z.string().trim().min(1, t('validation.required')),
    provinceCode: z.string().trim(),
    districtCode: z.string().trim(),
    wardCode: z.string().trim(),
    postalCode: z.string().trim(),
    countryCode: z
      .string()
      .trim()
      .regex(/^[A-Za-z]{2}$/, t('validation.country')),
    label: z.enum(['HOME', 'OFFICE', 'OTHER']),
    makeDefault: z.boolean(),
  });

type Values = z.infer<ReturnType<typeof schema>>;

type Props = {
  initial?: ShippingAddress;
  submitting?: boolean;
  onSubmit: (input: AddressInput, makeDefault: boolean) => void;
  onCancel: () => void;
};

const blankToNull = (v: string) => (v ? v : null);

export default function AddressForm({ initial, submitting, onSubmit, onCancel }: Props) {
  const t = useTranslations('address');
  const form = useForm<Values>({
    resolver: zodResolver(schema(t)),
    defaultValues: {
      fullName: initial?.fullName ?? '',
      phoneNumber: initial?.phoneNumber ?? '',
      addressLine: initial?.addressLine ?? '',
      provinceCode: initial?.provinceCode ?? '',
      districtCode: initial?.districtCode ?? '',
      wardCode: initial?.wardCode ?? '',
      postalCode: initial?.postalCode ?? '',
      countryCode: initial?.countryCode ?? 'VN',
      label: initial?.label ?? 'HOME',
      makeDefault: initial?.isDefault ?? false,
    },
  });

  const submit = (v: Values) =>
    onSubmit(
      {
        label: v.label,
        fullName: v.fullName,
        phoneNumber: v.phoneNumber,
        addressLine: v.addressLine,
        provinceCode: blankToNull(v.provinceCode),
        districtCode: blankToNull(v.districtCode),
        wardCode: blankToNull(v.wardCode),
        postalCode: blankToNull(v.postalCode),
        countryCode: v.countryCode.toUpperCase(),
      },
      v.makeDefault
    );

  const { errors } = form.formState;
  const text = (
    name: Exclude<keyof Values, 'label' | 'makeDefault'>,
    label: string,
    className = 'sm:col-span-6',
    inputProps: React.ComponentProps<'input'> = {}
  ) => (
    <InputCustom
      label={label}
      wrapperClassName={className}
      error={errors[name]?.message}
      {...inputProps}
      {...form.register(name)}
    />
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="grid grid-cols-1 sm:grid-cols-12 gap-3" noValidate>
        {text('fullName', t('full_name'), 'sm:col-span-6', { autoComplete: 'name' })}
        {text('phoneNumber', t('phone'), 'sm:col-span-6', { autoComplete: 'tel', inputMode: 'tel' })}
        {text('addressLine', t('address_line'), 'sm:col-span-12', { autoComplete: 'street-address' })}
        {text('wardCode', t('ward'), 'sm:col-span-4')}
        {text('districtCode', t('district'), 'sm:col-span-4')}
        {text('provinceCode', t('province'), 'sm:col-span-4')}
        {text('postalCode', t('postal_code'), 'sm:col-span-6', { autoComplete: 'postal-code' })}
        {text('countryCode', t('country'), 'sm:col-span-6', { autoComplete: 'country', maxLength: 2 })}
        <SelectCustom
          label={t('label')}
          wrapperClassName="sm:col-span-6"
          options={LABELS.map((l) => ({ value: l, label: t(`label_${l.toLowerCase()}`) }))}
          {...form.register('label')}
        />
        <FormField
          control={form.control}
          name="makeDefault"
          render={({ field }) => (
            <FormItem className="sm:col-span-6 flex items-end gap-2 pb-2">
              <FormControl>
                <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
              </FormControl>
              <FormLabel className="!mt-0">{t('set_default')}</FormLabel>
            </FormItem>
          )}
        />
        <div className="sm:col-span-12 flex justify-end gap-2">
          <ButtonCustom variant="outline" onClick={onCancel}>
            {t('cancel')}
          </ButtonCustom>
          <ButtonCustom type="submit" loading={submitting}>
            {t('confirm')}
          </ButtonCustom>
        </div>
      </form>
    </Form>
  );
}
