'use client';

import { getProductFacets } from '@/api/productApi';
import { ButtonCustom } from '@/components/custom';
import { Checkbox, Label } from '@/components/ui';
import { productListKey } from '@/features/product/filters';
import type { FacetGroup } from '@/graphql/types';
import type { ProductFilter } from '@/models/types';
import { FACET_VALUE_PREVIEW } from '@/utils/constants/limits';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

type FacetKind = 'attributes' | 'options';

interface FacetFilterProps {
  filter: ProductFilter;
  onChange: (filter: ProductFilter) => void;
}

interface FacetGroupFieldProps {
  group: FacetGroup;
  kind: FacetKind;
  selected: string[];
  onToggle: (kind: FacetKind, key: string, value: string) => void;
}

function FacetGroupField({ group, kind, selected, onToggle }: FacetGroupFieldProps) {
  const t = useTranslations('product');
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? group.values : group.values.slice(0, FACET_VALUE_PREVIEW);
  const idBase = `facet-${kind}-${group.key}`.replace(/\s+/g, '-');

  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{group.key}</legend>
      <ul className="space-y-1">
        {visible.map((b) => {
          const id = `${idBase}-${b.value}`.replace(/\s+/g, '-');
          return (
            <li key={b.value} className="flex items-center gap-2">
              <Checkbox id={id} checked={selected.includes(b.value)} onCheckedChange={() => onToggle(kind, group.key, b.value)} />
              <Label htmlFor={id} className="font-normal">
                {b.value} <span className="text-muted-foreground">({b.count})</span>
              </Label>
            </li>
          );
        })}
      </ul>
      {group.values.length > FACET_VALUE_PREVIEW && (
        <ButtonCustom variant="link" size="sm" className="px-0" onClick={() => setShowAll((v) => !v)}>
          {showAll ? t('show_less') : t('show_more')}
        </ButtonCustom>
      )}
    </fieldset>
  );
}

export default function FacetFilter({ filter, onChange }: FacetFilterProps) {
  const { data } = useQuery({
    queryKey: [...productListKey(filter), 'facets'],
    queryFn: () => getProductFacets(filter),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });

  const handleToggle = (kind: FacetKind, key: string, value: string) => {
    const groups = { ...(filter[kind] ?? {}) };
    const current = groups[key] ?? [];
    groups[key] = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    if (groups[key].length === 0) delete groups[key];
    onChange({ ...filter, [kind]: Object.keys(groups).length > 0 ? groups : undefined });
  };

  const render = (kind: FacetKind, groups: FacetGroup[] | undefined) =>
    (groups ?? [])
      .filter((g) => g.values.length > 0)
      .map((g) => <FacetGroupField key={`${kind}-${g.key}`} group={g} kind={kind} selected={filter[kind]?.[g.key] ?? []} onToggle={handleToggle} />);

  return (
    <>
      {render('options', data?.options)}
      {render('attributes', data?.attributes)}
    </>
  );
}
