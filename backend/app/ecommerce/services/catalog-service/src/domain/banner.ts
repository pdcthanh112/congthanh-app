import { DomainError } from "@ecommerce/platform/errors";

export interface BannerProps {
  id: string;
  title: string;
  imageUrl: string;
  linkUrl: string | null;
  sortOrder: number;
  active: boolean;
  startsAt: Date | null;
  endsAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  version: number;
}

export interface BannerDraft {
  title: string;
  imageUrl: string;
  linkUrl?: string | null | undefined;
  sortOrder?: number | null | undefined;
  active?: boolean | null | undefined;
  startsAt?: Date | null | undefined;
  endsAt?: Date | null | undefined;
}

export const MAX_BANNER_TITLE = 120;

export const MAX_BANNER_URL = 1500;

export const MAX_VISIBLE_BANNERS = 10;

export function normalizeBanner(draft: BannerDraft): Pick<BannerProps, "title" | "imageUrl" | "linkUrl" | "sortOrder" | "active" | "startsAt" | "endsAt"> {
  const title = draft.title?.trim();
  if (!title) throw DomainError.invalid("banner title is required");
  if (title.length > MAX_BANNER_TITLE) throw DomainError.invalid(`banner title is at most ${MAX_BANNER_TITLE} characters`);
  const imageUrl = requireHttpUrl(draft.imageUrl?.trim() ?? "", "imageUrl");
  const linkUrl = normalizeLink(draft.linkUrl);
  const sortOrder = draft.sortOrder ?? 0;
  if (!Number.isInteger(sortOrder) || sortOrder < 0) throw DomainError.invalid("sortOrder must be a non-negative integer");
  const startsAt = draft.startsAt ?? null;
  const endsAt = draft.endsAt ?? null;
  if (startsAt && endsAt && endsAt <= startsAt) throw DomainError.invalid("endsAt must be after startsAt");
  return { title, imageUrl, linkUrl, sortOrder, active: draft.active ?? true, startsAt, endsAt };
}

export function isBannerVisible(banner: Pick<BannerProps, "active" | "startsAt" | "endsAt">, now: Date): boolean {
  if (!banner.active) return false;
  if (banner.startsAt && banner.startsAt > now) return false;
  if (banner.endsAt && banner.endsAt <= now) return false;
  return true;
}

function normalizeLink(link: string | null | undefined): string | null {
  const value = link?.trim();
  if (!value) return null;
  if (value.startsWith("/") && !value.startsWith("//")) return checkLength(value, "linkUrl");
  return requireHttpUrl(value, "linkUrl");
}

function requireHttpUrl(value: string, field: string): string {
  if (!value) throw DomainError.invalid(`${field} is required`);
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw DomainError.invalid(`${field} is not a valid URL`);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw DomainError.invalid(`${field} must use http or https`);
  return checkLength(value, field);
}

function checkLength(value: string, field: string): string {
  if (value.length > MAX_BANNER_URL) throw DomainError.invalid(`${field} is at most ${MAX_BANNER_URL} characters`);
  return value;
}
