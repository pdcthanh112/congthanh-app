import { DomainError } from '@ecommerce/platform/errors';

export type TagStatus = 'ACTIVE' | 'INACTIVE';

export interface TagProps {
  id: number;
  name: string;
  status: TagStatus;
  createdAt: Date;
  updatedAt: Date;
}

export const MAX_TAGS_PER_PRODUCT = 20;
/** Độ dài tối đa của tên tag. */
export const MAX_TAG_NAME = 50;

export function normalizeTagName(name: string): string {
  const n = name?.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!n) throw DomainError.invalid('tag name is required');
  if (n.length > MAX_TAG_NAME) throw DomainError.invalid(`tag name is at most ${MAX_TAG_NAME} characters`);
  return n;
}
