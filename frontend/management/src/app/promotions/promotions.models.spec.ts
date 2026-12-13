import { emptyPromotionDraft, toPromotionRequest, validatePromotionDraft } from './promotions.models';

describe('validatePromotionDraft', () => {
  it('giới hạn phần trăm giảm tối đa 100', () => {
    const draft = { ...emptyPromotionDraft(), code: 'SALE', discountValue: '120', currency: 'VND' };
    expect(validatePromotionDraft(draft)).toEqual(['Percentage discount cannot exceed 100.']);
  });

  it('bắt buộc currency kể cả khi giảm theo phần trăm', () => {
    const draft = { ...emptyPromotionDraft(), code: 'SALE', discountValue: '10' };
    expect(validatePromotionDraft(draft)).toEqual(['A 3-letter currency is required (e.g. VND).']);
  });

  it('yêu cầu kết thúc sau bắt đầu', () => {
    const draft = { ...emptyPromotionDraft(), code: 'SALE', discountValue: '10', currency: 'VND', startsAt: '2026-12-10T00:00', endsAt: '2026-12-01T00:00' };
    expect(validatePromotionDraft(draft)).toEqual(['End time must be after start time.']);
  });
});

describe('toPromotionRequest', () => {
  it('viết hoa mã và currency, để trống thành null', () => {
    const request = toPromotionRequest({ ...emptyPromotionDraft(), code: ' sale10 ', discountValue: '10', currency: 'vnd' });
    expect(request.code).toBe('SALE10');
    expect(request.currency).toBe('VND');
    expect(request.minSubtotal).toBeNull();
    expect(request.startsAt).toBeNull();
  });
});
