'use client';

import { answerProductQuestion, askProductQuestion, getProductQuestions } from '@/api/reviewApi';
import QueryError from '@/components/common/QueryError';
import { BadgeCustom, ButtonCustom, PaginationCustom, TextareaCustom } from '@/components/custom';
import { Skeleton } from '@/components/ui';
import type { ProductQuestion } from '@/graphql/types';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import useAppModalStore from '@/store/useAppModal';
import { ANSWER_MAX_LENGTH, QUESTION_MAX_LENGTH, QUESTION_MIN_LENGTH, QUESTION_PAGE_SIZE } from '@/utils/constants/limits';
import { QUESTION_KEY } from '@/utils/constants/queryKey';
import { formatDate } from '@/utils/date';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { useLocale, useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { toast } from 'react-toastify';

function AnswerForm({ question, productId }: { question: ProductQuestion; productId: string }) {
  const t = useTranslations('question');
  const errorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const [content, setContent] = useState('');
  const mutation = useMutation({
    mutationFn: () => answerProductQuestion(question.id, content.trim()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUESTION_KEY, productId] });
      setContent('');
      toast.success(t('answered'));
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (content.trim()) mutation.mutate();
  };

  return (
    <form onSubmit={handleSubmit} className="mt-2 flex flex-wrap items-end gap-2">
      <TextareaCustom
        id={`answer-${question.id}`}
        label={t('your_answer')}
        hideLabel
        placeholder={t('your_answer')}
        rows={2}
        value={content}
        maxLength={ANSWER_MAX_LENGTH}
        onChange={(e) => setContent(e.target.value)}
        wrapperClassName="flex-1"
      />
      <ButtonCustom type="submit" size="sm" variant="outline" loading={mutation.isPending} disabled={!content.trim()}>
        {t('answer')}
      </ButtonCustom>
    </form>
  );
}

export default function ProductQuestions({ productId }: { productId: string }) {
  const t = useTranslations('question');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const { status } = useSession();
  const openModalAuth = useAppModalStore((s) => s.openModalAuth);
  const [page, setPage] = useState(1);
  const [content, setContent] = useState('');

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: [QUESTION_KEY, productId, page],
    queryFn: () => getProductQuestions(productId, page, QUESTION_PAGE_SIZE),
    placeholderData: keepPreviousData,
  });

  const ask = useMutation({
    mutationFn: () => askProductQuestion(productId, content.trim()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUESTION_KEY, productId] });
      setContent('');
      toast.success(t('asked'));
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const authenticated = status === 'authenticated';
  const tooShort = content.trim().length < QUESTION_MIN_LENGTH;

  const handleAsk = (e: FormEvent) => {
    e.preventDefault();
    if (!authenticated) {
      openModalAuth();
      return;
    }
    if (!tooShort) ask.mutate();
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleAsk} className="space-y-2">
        <TextareaCustom
          id="ask-question"
          label={t('ask_label')}
          placeholder={t('ask_placeholder')}
          rows={2}
          value={content}
          maxLength={QUESTION_MAX_LENGTH}
          showCount
          onChange={(e) => setContent(e.target.value)}
          hint={t('ask_hint', { min: QUESTION_MIN_LENGTH })}
        />
        <ButtonCustom type="submit" size="sm" loading={ask.isPending} disabled={authenticated && tooShort}>
          {authenticated ? t('ask') : t('login_to_ask')}
        </ButtonCustom>
      </form>

      {isPending && <Skeleton className="h-24 w-full" />}
      {isError && <QueryError onRetry={() => refetch()} />}
      {data?.total === 0 && <p className="text-sm text-muted-foreground">{t('empty')}</p>}
      <ul className="divide-y">
        {data?.items.map((q) => (
          <li key={q.id} className="space-y-2 py-3">
            <p className="font-medium">
              <span aria-hidden>Q: </span>
              {q.content}
            </p>
            <p className="text-xs text-muted-foreground">{t('asked_by', { name: q.authorName, date: formatDate(q.createdAt, locale) })}</p>
            <ul className="space-y-2 ps-4">
              {q.answers.map((a) => (
                <li key={a.id} className="text-sm">
                  <p>
                    <span aria-hidden>A: </span>
                    {a.content}
                  </p>
                  <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    {a.authorName}
                    {a.role !== 'CUSTOMER' && <BadgeCustom size="sm">{t(`role.${a.role}`)}</BadgeCustom>}
                    {a.verifiedBuyer && (
                      <BadgeCustom size="sm" tone="success">
                        {t('verified_buyer')}
                      </BadgeCustom>
                    )}
                    <span>{formatDate(a.createdAt, locale)}</span>
                  </p>
                </li>
              ))}
            </ul>
            {authenticated && <AnswerForm question={q} productId={productId} />}
          </li>
        ))}
      </ul>
      {data && data.total > QUESTION_PAGE_SIZE && <PaginationCustom page={page} totalPage={Math.ceil(data.total / QUESTION_PAGE_SIZE)} onChange={setPage} />}
    </div>
  );
}
