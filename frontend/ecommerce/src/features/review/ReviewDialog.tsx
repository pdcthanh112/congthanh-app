'use client';

import MediaUploader from '@/components/common/MediaUploader';
import { ButtonCustom, DialogCustom, InputCustom, TextareaCustom } from '@/components/custom';
import { DialogFooter, Form, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui';
import type { EditReviewInput, MyReview, ProductRef } from '@/graphql/types';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import { reviewSchema, type ReviewFormValues } from '@/models/schema/reviewSchema';
import { REVIEW_MEDIA_TYPES } from '@/utils/constants/enum';
import { REVIEW_CONTENT_MAX, REVIEW_MEDIA_MAX_BYTES, REVIEW_MEDIA_MAX_FILES, REVIEW_TITLE_MAX } from '@/utils/constants/limits';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { useEditReview, useSubmitReview } from './hooks';
import StarInput from './StarInput';

type ReviewDialogProps =
  | { mode: 'create'; product: ProductRef; orderId: string; review?: never }
  | { mode: 'edit'; product: ProductRef; review: MyReview; orderId?: never };

const blankToNull = (v: string) => v || null;

export default function ReviewDialog(props: ReviewDialogProps) {
  const t = useTranslations('review');
  const errorMessage = useErrorMessage();
  const [open, setOpen] = useState(false);
  const submit = useSubmitReview();
  const edit = useEditReview();
  const pending = submit.isPending || edit.isPending;
  const [mediaUrls, setMediaUrls] = useState<string[]>(props.review?.mediaUrls ?? []);

  const form = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema(t)),
    defaultValues: {
      rating: props.review?.rating ?? 0,
      title: props.review?.title ?? '',
      content: props.review?.content ?? '',
    },
  });

  const handleSubmit = (v: ReviewFormValues) => {
    const input: EditReviewInput = {
      rating: v.rating,
      title: blankToNull(v.title),
      content: blankToNull(v.content),
      mediaUrls,
    };
    const callbacks = {
      onSuccess: () => {
        toast.success(t(props.mode === 'create' ? 'submitted' : 'updated'));
        setOpen(false);
      },
      onError: (e: unknown) => toast.error(errorMessage(e)),
    };
    if (props.mode === 'create') {
      submit.mutate({ ...input, orderId: props.orderId, productId: props.product.id }, callbacks);
      return;
    }
    edit.mutate({ id: props.review.id, input, version: props.review.version }, callbacks);
  };

  const formId = `review-form-${props.product.id}`;
  const { errors } = form.formState;

  return (
    <DialogCustom
      title={t(props.mode === 'create' ? 'write_title' : 'edit_title')}
      description={props.product.name}
      open={open}
      onOpenChange={setOpen}
      trigger={
        <ButtonCustom size="sm" variant={props.mode === 'create' ? 'default' : 'outline'}>
          {t(props.mode === 'create' ? 'write' : 'edit')}
        </ButtonCustom>
      }
      footer={
        <DialogFooter>
          <ButtonCustom variant="ghost" onClick={() => setOpen(false)}>
            {t('cancel')}
          </ButtonCustom>
          <ButtonCustom type="submit" form={formId} loading={pending}>
            {t(props.mode === 'create' ? 'submit' : 'save')}
          </ButtonCustom>
        </DialogFooter>
      }
    >
      <Form {...form}>
        <form id={formId} onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4" noValidate>
          <FormField
            control={form.control}
            name="rating"
            render={({ field }) => (
              <FormItem>
                <FormLabel id="review-rating-label">{t('rating')}</FormLabel>
                <StarInput value={field.value} onChange={field.onChange} labelledBy="review-rating-label" />
                <FormMessage />
              </FormItem>
            )}
          />
          <InputCustom
            label={t('title_label')}
            maxLength={REVIEW_TITLE_MAX}
            error={errors.title?.message}
            {...form.register('title')}
          />
          <TextareaCustom
            label={t('content_label')}
            rows={5}
            maxLength={REVIEW_CONTENT_MAX}
            placeholder={t('content_placeholder')}
            error={errors.content?.message}
            {...form.register('content')}
          />
          <MediaUploader
            purpose="REVIEW"
            label={t('media_label')}
            value={mediaUrls}
            onChange={setMediaUrls}
            accept={REVIEW_MEDIA_TYPES}
            maxFiles={REVIEW_MEDIA_MAX_FILES}
            maxBytes={REVIEW_MEDIA_MAX_BYTES}
          />
        </form>
      </Form>
    </DialogCustom>
  );
}
