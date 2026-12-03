'use client';

import { cn } from '@/lib/utils';
import { Star } from 'lucide-react';
import { useTranslations } from 'next-intl';

const STARS = [1, 2, 3, 4, 5] as const;

interface StarInputProps {
  value: number;
  onChange: (value: number) => void;
  labelledBy?: string;
}

export default function StarInput({ value, onChange, labelledBy }: StarInputProps) {
  const t = useTranslations('review');
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="flex gap-1">
      {STARS.map((star) => (
        <label key={star} className="cursor-pointer">
          <input
            type="radio"
            name="review-rating"
            value={star}
            checked={value === star}
            onChange={() => onChange(star)}
            className="peer sr-only"
            aria-label={t('star_label', { count: star })}
          />
          <Star
            size={28}
            aria-hidden
            className={cn(
              'rounded peer-focus-visible:ring-2 peer-focus-visible:ring-ring',
              star <= value ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
            )}
          />
        </label>
      ))}
    </div>
  );
}
