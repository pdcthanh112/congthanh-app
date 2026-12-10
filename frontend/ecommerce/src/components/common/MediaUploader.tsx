'use client';

import { uploadMedia } from '@/api/mediaApi';
import { ButtonCustom, ImageCustom } from '@/components/custom';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import type { MediaPurpose } from '@/utils/constants/enum';
import { useMutation } from '@tanstack/react-query';
import { ImagePlus, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useRef } from 'react';
import { toast } from 'react-toastify';

interface MediaUploaderProps {
  purpose: MediaPurpose;
  value: string[];
  onChange: (urls: string[]) => void;
  accept: readonly string[];
  maxFiles: number;
  maxBytes: number;
  label: string;
}

const isVideo = (url: string) => /\.(mp4|webm)(\?|$)/i.test(url);

export default function MediaUploader({ purpose, value, onChange, accept, maxFiles, maxBytes, label }: MediaUploaderProps) {
  const t = useTranslations('common');
  const errorMessage = useErrorMessage();
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);

  const upload = useMutation({ mutationFn: (file: File) => uploadMedia(file, purpose) });

  const handleFiles = async (files: FileList | null) => {
    if (!files) return;
    const room = maxFiles - value.length;
    const picked = [...files].slice(0, room);
    if (files.length > room) toast.warn(t('upload_too_many', { max: maxFiles }));
    const added: string[] = [];
    for (const file of picked) {
      if (!accept.includes(file.type)) {
        toast.error(t('upload_type_not_allowed', { name: file.name }));
        continue;
      }
      if (file.size > maxBytes) {
        toast.error(t('upload_too_large', { name: file.name, max: Math.floor(maxBytes / (1024 * 1024)) }));
        continue;
      }
      try {
        const media = await upload.mutateAsync(file);
        if (media.url) added.push(media.url);
      } catch (e) {
        toast.error(errorMessage(e));
      }
    }
    if (added.length > 0) onChange([...value, ...added]);
    if (input.current) input.current.value = '';
  };

  return (
    <div className="space-y-2">
      <label htmlFor={inputId} className="text-sm font-medium">
        {label}
      </label>
      <ul className="flex flex-wrap gap-2">
        {value.map((url) => (
          <li key={url} className="relative h-20 w-20 overflow-hidden rounded border border-border">
            {isVideo(url) ? <video src={url} className="h-full w-full object-cover" muted /> : <ImageCustom src={url} alt="" fill sizes="80px" className="object-cover" />}
            <button
              type="button"
              aria-label={t('remove')}
              onClick={() => onChange(value.filter((u) => u !== url))}
              className="absolute end-0.5 top-0.5 rounded-full bg-background/80 p-0.5"
            >
              <X size={14} aria-hidden />
            </button>
          </li>
        ))}
        {value.length < maxFiles && (
          <li>
            <ButtonCustom type="button" variant="outline" className="h-20 w-20" loading={upload.isPending} onClick={() => input.current?.click()} aria-label={label}>
              <ImagePlus aria-hidden />
            </ButtonCustom>
          </li>
        )}
      </ul>
      <input ref={input} id={inputId} type="file" className="sr-only" accept={accept.join(',')} multiple onChange={(e) => handleFiles(e.target.files)} />
    </div>
  );
}
