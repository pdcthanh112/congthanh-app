'use client';

import { addSearchHistoryItem, getSearchHistory, getSearchRecommend, getTrendingSearches, removeSearchHistoryItem } from '@/api/searchApi';
import { Input } from '@/components/ui';
import useDebounce from '@/hooks/useDebounce';
import { useRouter } from '@/i18n/routing';
import { cn } from '@/lib/utils';
import { SEARCH_TRENDING_LIMIT } from '@/utils/constants/limits';
import { PATH } from '@/utils/constants/path';
import { SEARCH_KEY } from '@/utils/constants/queryKey';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Clock, Loader2, Search, TrendingUp, X } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useId, useRef, useState } from 'react';

/** Từ khoá thịnh hành đổi chậm nên giữ 5 phút, không gọi lại mỗi lần mở khung tìm. */
const TRENDING_STALE_MS = 5 * 60 * 1000;

interface SearchComponentProps {
  className?: string;
  variant?: 'header' | 'hero';
}

export default function SearchComponent({ className, variant = 'header' }: SearchComponentProps) {
  const isHero = variant === 'hero';
  const t = useTranslations('search');
  const router = useRouter();
  const queryClient = useQueryClient();
  const { status } = useSession();
  const listboxId = useId();

  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounced = useDebounce(searchTerm, 300);

  const { data: history = [] } = useQuery({
    queryKey: [SEARCH_KEY, 'history'],
    queryFn: async () => (await getSearchHistory()).data,
    enabled: status === 'authenticated',
  });

  const { data: trending = [] } = useQuery({
    queryKey: [SEARCH_KEY, 'trending'],
    queryFn: () => getTrendingSearches(SEARCH_TRENDING_LIMIT),
    staleTime: TRENDING_STALE_MS,
    enabled: open,
  });

  const { data: recommend = [], isFetching } = useQuery({
    queryKey: [SEARCH_KEY, 'recommend', debounced],
    queryFn: async () => {
      const lower = debounced.toLowerCase();
      const list = await getSearchRecommend(debounced);
      // Gợi ý bắt đầu bằng từ khoá lên trước.
      return [...list].sort((a, b) => Number(b.toLowerCase().startsWith(lower)) - Number(a.toLowerCase().startsWith(lower)));
    },
    enabled: debounced.trim().length > 0,
  });

  const { mutate: recordSearch } = useMutation({
    mutationFn: (keyword: string) => addSearchHistoryItem(keyword),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [SEARCH_KEY, 'history'] }),
  });
  const { mutate: removeSearch } = useMutation({
    mutationFn: (keyword: string) => removeSearchHistoryItem(keyword),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [SEARCH_KEY, 'history'] }),
  });

  const firstMatch = searchTerm ? recommend.find((s) => s.toLowerCase().startsWith(searchTerm.toLowerCase())) : undefined;
  const completion = firstMatch ? firstMatch.slice(searchTerm.length) : '';

  // Từ khoá đổi thì bỏ chọn gợi ý: cập nhật ngay khi render (mẫu "lưu giá trị trước" của React) thay vì effect.
  const [prevDebounced, setPrevDebounced] = useState(debounced);
  if (prevDebounced !== debounced) {
    setPrevDebounced(debounced);
    setSelectedIndex(-1);
  }

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const handleSearch = (term: string) => {
    const keyword = term.trim();
    if (!keyword) return;
    if (status === 'authenticated') recordSearch(keyword);
    setSearchTerm(keyword);
    setOpen(false);
    router.push({ pathname: PATH.PRODUCT_PATH_URL.PRODUCT, query: { keyword } });
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if ((event.key === 'Tab' || event.key === 'ArrowRight') && completion) {
      event.preventDefault();
      setSearchTerm(searchTerm + completion);
      return;
    }
    switch (event.key) {
      case 'ArrowDown':
        if (recommend.length === 0) return;
        event.preventDefault();
        setOpen(true);
        setSelectedIndex((prev) => (prev < recommend.length - 1 ? prev + 1 : 0));
        break;
      case 'ArrowUp':
        if (recommend.length === 0) return;
        event.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : recommend.length - 1));
        break;
      case 'Enter':
        event.preventDefault();
        handleSearch(selectedIndex >= 0 ? recommend[selectedIndex] : searchTerm);
        break;
      case 'Escape':
        setOpen(false);
        setSelectedIndex(-1);
        break;
    }
  };

  const optionId = (i: number) => `${listboxId}-opt-${i}`;
  const showSuggestions = open && searchTerm.trim().length > 0;
  // Chưa gõ gì mà không có từ khoá thịnh hành lẫn lịch sử thì không mở khung rỗng.
  const showIdlePanel = open && !showSuggestions && (trending.length > 0 || history.length > 0);

  return (
    <div
      className={cn('relative flex grow items-center border bg-background', isHero ? 'h-14 rounded-xl p-1.5 shadow-sm' : 'h-10 rounded-full bg-muted/60', className)}
      ref={containerRef}
    >
      <div className="relative h-full w-full">
        <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        {completion && (
          <div className="absolute inset-0 ps-9 pointer-events-none flex items-center text-sm" aria-hidden>
            <span className="invisible whitespace-pre">{searchTerm}</span>
            <span className="text-muted-foreground bg-muted px-0.5 rounded">{completion}</span>
          </div>
        )}
        <Input
          ref={inputRef}
          role="combobox"
          aria-label={t('label')}
          aria-expanded={showSuggestions || showIdlePanel}
          aria-controls={listboxId}
          aria-autocomplete="both"
          aria-activedescendant={selectedIndex >= 0 ? optionId(selectedIndex) : undefined}
          placeholder={t('placeholder')}
          className="h-full w-full rounded-none border-0 bg-transparent ps-9 pe-16 shadow-none focus-visible:ring-0 dark:bg-transparent"
          onFocus={() => setOpen(true)}
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
        />
        <div className="absolute inset-y-0 end-0 pe-3 flex items-center gap-2">
          {isFetching && <Loader2 className="h-5 w-5 text-primary animate-spin" aria-hidden />}
          {searchTerm && !isFetching && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                inputRef.current?.focus();
              }}
              className="p-1 hover:bg-muted rounded-full"
              aria-label={t('clear')}
            >
              <X className="h-4 w-4 text-muted-foreground" aria-hidden />
            </button>
          )}
        </div>
      </div>
      {isHero ? (
        <button
          type="button"
          onClick={() => handleSearch(searchTerm)}
          className="flex h-full shrink-0 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 sm:px-6"
        >
          <span className="hidden sm:inline">{t('submit')}</span>
          <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => handleSearch(searchTerm)}
          className="flex h-full shrink-0 items-center rounded-e-full px-4 text-muted-foreground hover:text-foreground"
          aria-label={t('submit')}
        >
          <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
        </button>
      )}

      {(showSuggestions || showIdlePanel) && (
        <div className="absolute top-full start-0 w-full mt-2 bg-popover text-popover-foreground rounded-lg shadow-lg border z-50">
          {showSuggestions ? (
            <>
              <ul id={listboxId} role="listbox" aria-label={t('label')} className="p-2 max-h-80 overflow-y-auto">
                {recommend.map((item, index) => (
                  <li
                    key={item}
                    id={optionId(index)}
                    role="option"
                    aria-selected={selectedIndex === index}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleSearch(item)}
                    className={cn('px-3 py-2 rounded cursor-pointer truncate hover:bg-muted', selectedIndex === index && 'bg-accent text-accent-foreground')}
                  >
                    {item.toLowerCase().startsWith(searchTerm.toLowerCase()) ? (
                      <>
                        <span className="font-medium text-primary">{item.slice(0, searchTerm.length)}</span>
                        {item.slice(searchTerm.length)}
                      </>
                    ) : (
                      item
                    )}
                  </li>
                ))}
              </ul>
              {!isFetching && recommend.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">{t('no_suggestion', { term: searchTerm })}</p>}
              {recommend.length > 0 && <p className="px-4 py-2 bg-muted text-xs text-muted-foreground border-t border-border">{t('keyboard_hint')}</p>}
            </>
          ) : (
            <div id={listboxId}>
              {trending.length > 0 && (
                <div className="p-4">
                  <h3 className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                    <TrendingUp className="w-4 h-4" aria-hidden />
                    {t('trending')}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {trending.map((term) => (
                      <button type="button" key={term} className="py-1 px-2 border border-border hover:bg-muted rounded text-sm" onClick={() => handleSearch(term)}>
                        # {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {history.length > 0 && (
                <div className="p-4 border-t border-border first:border-t-0">
                  <h3 className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                    <Clock className="w-4 h-4" aria-hidden />
                    {t('recent')}
                  </h3>
                  <ul>
                    {history.map((entry) => (
                      <li key={entry.keyword} className="flex items-center justify-between rounded hover:bg-muted">
                        <button type="button" className="flex-1 text-start py-2 px-2" onClick={() => handleSearch(entry.keyword)}>
                          {entry.keyword}
                        </button>
                        <button
                          type="button"
                          className="p-2 text-muted-foreground hover:text-muted-foreground"
                          aria-label={t('remove', { term: entry.keyword })}
                          onClick={() => removeSearch(entry.keyword)}
                        >
                          <X className="w-4 h-4" aria-hidden />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
