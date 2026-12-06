import { DomainError } from '@ecommerce/platform/errors';

export const SEARCH_HISTORY_LIMIT = 30;
/** Từ khoá dài hơn bị cắt bớt trước khi lưu. */
export const MAX_KEYWORD_LENGTH = 200;

/** Chỉ tính lượt tìm trong 7 ngày gần nhất khi xếp hạng từ khoá thịnh hành. */
export const TRENDING_SEARCH_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
/** Từ khoá phải được ít nhất 2 khách khác nhau tìm mới hiện công khai, tránh lộ từ khoá riêng của một người. */
export const TRENDING_SEARCH_MIN_SEARCHERS = 2;
export const TRENDING_SEARCH_LIMIT = 20;

export interface SearchEntry {
  keyword: string;
  searchedAt: Date;
}

export function normalizeKeyword(keyword: string): string {
  const k = keyword?.trim().replace(/\s+/g, ' ');
  if (!k) throw DomainError.invalid('keyword is required');
  return k.slice(0, MAX_KEYWORD_LENGTH);
}
