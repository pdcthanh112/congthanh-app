import { describe, expect, it } from 'vitest';
import { isBannerVisible, normalizeBanner } from './banner.js';

const image = 'https://cdn.example.com/banner/1.webp';

describe('normalizeBanner', () => {
  it('cắt khoảng trắng, mặc định đang bật và thứ tự 0', () => {
    const banner = normalizeBanner({ title: '  Sale cuối năm ', imageUrl: image, linkUrl: ' /category/sale ' });
    expect(banner).toEqual({
      title: 'Sale cuối năm',
      imageUrl: image,
      linkUrl: '/category/sale',
      sortOrder: 0,
      active: true,
      startsAt: null,
      endsAt: null,
    });
  });

  it('từ chối tiêu đề rỗng và ảnh không phải URL http(s)', () => {
    expect(() => normalizeBanner({ title: ' ', imageUrl: image })).toThrow('banner title is required');
    expect(() => normalizeBanner({ title: 'A', imageUrl: 'javascript:alert(1)' })).toThrow('imageUrl must use http or https');
  });

  it('từ chối link dạng //host và link javascript', () => {
    expect(() => normalizeBanner({ title: 'A', imageUrl: image, linkUrl: '//evil.example' })).toThrow('linkUrl is not a valid URL');
    expect(() => normalizeBanner({ title: 'A', imageUrl: image, linkUrl: 'javascript:alert(1)' })).toThrow('linkUrl must use http or https');
  });

  it('từ chối thời điểm kết thúc không sau thời điểm bắt đầu', () => {
    const at = new Date('2026-12-01T00:00:00Z');
    expect(() => normalizeBanner({ title: 'A', imageUrl: image, startsAt: at, endsAt: at })).toThrow('endsAt must be after startsAt');
  });
});

describe('isBannerVisible', () => {
  const now = new Date('2026-12-05T00:00:00Z');

  it('chỉ hiện banner đang bật trong khoảng thời gian', () => {
    expect(isBannerVisible({ active: true, startsAt: null, endsAt: null }, now)).toBe(true);
    expect(isBannerVisible({ active: false, startsAt: null, endsAt: null }, now)).toBe(false);
    expect(isBannerVisible({ active: true, startsAt: new Date('2026-12-06T00:00:00Z'), endsAt: null }, now)).toBe(false);
    expect(isBannerVisible({ active: true, startsAt: null, endsAt: now }, now)).toBe(false);
  });
});
