'use client';

import { getBrands } from '@/api/brandApi';
import { ButtonCustom } from '@/components/custom';
import { Checkbox, Label } from '@/components/ui';
import { BRAND_FILTER_PREVIEW } from '@/utils/constants/limits';
import { BRAND_KEY } from '@/utils/constants/queryKey';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

interface BrandFilterProps {
  selected: string[];
  onChange: (brandIds: string[]) => void;
}

export default function BrandFilter({ selected, onChange }: BrandFilterProps) {
  const t = useTranslations('product');
  const [showAll, setShowAll] = useState(false);
  const { data: brands = [] } = useQuery({ queryKey: [BRAND_KEY], queryFn: getBrands, staleTime: 5 * 60_000 });

  if (brands.length === 0) return null;
  const visible = showAll ? brands : brands.slice(0, BRAND_FILTER_PREVIEW);

  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((b) => b !== id) : [...selected, id]);

  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{t('brand')}</legend>
      <ul className="space-y-1">
        {visible.map((brand) => {
          const id = String(brand.id);
          return (
            <li key={id} className="flex items-center gap-2">
              <Checkbox id={`brand-${id}`} checked={selected.includes(id)} onCheckedChange={() => toggle(id)} />
              <Label htmlFor={`brand-${id}`} className="font-normal">
                {brand.name}
              </Label>
            </li>
          );
        })}
      </ul>
      {brands.length > BRAND_FILTER_PREVIEW && (
        <ButtonCustom variant="link" size="sm" className="px-0" onClick={() => setShowAll((v) => !v)}>
          {showAll ? t('show_less') : t('show_more')}
        </ButtonCustom>
      )}
    </fieldset>
  );
}
