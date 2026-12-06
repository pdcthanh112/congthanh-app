import { bannerState, emptyBannerDraft, toBannerInput, validateBannerDraft } from './banners.models';

describe('bannerState', () => {
  const now = new Date('2026-12-05T10:00:00Z');

  it('phân biệt đang hiển thị, chờ tới giờ, hết hạn, đang tắt', () => {
    expect(bannerState({ active: true, startsAt: null, endsAt: null }, now)).toBe('SHOWING');
    expect(bannerState({ active: true, startsAt: '2026-12-06T00:00:00Z', endsAt: null }, now)).toBe('SCHEDULED');
    expect(bannerState({ active: true, startsAt: null, endsAt: '2026-12-05T10:00:00Z' }, now)).toBe('EXPIRED');
    expect(bannerState({ active: false, startsAt: null, endsAt: null }, now)).toBe('OFF');
  });
});

describe('validateBannerDraft', () => {
  const valid = { ...emptyBannerDraft(0), title: 'Sale', imageUrl: 'https://cdn.example.com/b.webp' };

  it('chấp nhận link trong app và link https', () => {
    expect(validateBannerDraft({ ...valid, linkUrl: '/category/sale' })).toEqual([]);
    expect(validateBannerDraft({ ...valid, linkUrl: 'https://partner.example.com' })).toEqual([]);
  });

  it('từ chối link //host, javascript: và thiếu ảnh', () => {
    expect(validateBannerDraft({ ...valid, linkUrl: '//evil.example' })).toContain('Đường dẫn phải bắt đầu bằng / (trong app) hoặc http(s)://.');
    expect(validateBannerDraft({ ...valid, linkUrl: 'javascript:alert(1)' })).toContain('Đường dẫn phải bắt đầu bằng / (trong app) hoặc http(s)://.');
    expect(validateBannerDraft({ ...valid, imageUrl: '' })).toEqual(['Cần tải ảnh banner lên.']);
  });

  it('link trống gửi null, giờ trống gửi null', () => {
    expect(toBannerInput({ ...valid, linkUrl: '  ' })).toEqual(jasmine.objectContaining({ linkUrl: null, startsAt: null, endsAt: null }));
  });
});
