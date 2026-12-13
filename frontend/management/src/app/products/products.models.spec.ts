import {
  emptyProductDraft,
  emptyVariantDraft,
  toProductDraft,
  toVariantRequest,
  validateProductDraft,
  validateVariantDraft,
} from './products.models';

describe('validateProductDraft', () => {
  it('bắt buộc currency khi có giá', () => {
    const draft = { ...emptyProductDraft(), name: 'Áo', categoryIds: ['1'], price: '199000' };
    expect(validateProductDraft(draft)).toEqual(['A price needs a 3-letter currency (e.g. VND).']);
  });

  it('chấp nhận bản nháp đủ tên, danh mục, giá và currency', () => {
    const draft = { ...emptyProductDraft(), name: 'Áo', categoryIds: ['1'], price: '199000', currency: 'VND' };
    expect(validateProductDraft(draft)).toEqual([]);
  });

  it('từ chối giá âm hoặc quá 4 chữ số lẻ', () => {
    const draft = { ...emptyProductDraft(), name: 'Áo', categoryIds: ['1'], currency: 'USD', price: '1.23456' };
    expect(validateProductDraft(draft)).toContain('Price must be a non-negative number with at most 4 decimals.');
  });
});

describe('toProductDraft', () => {
  it('lấy id danh mục và thương hiệu từ ProductDTO', () => {
    const draft = toProductDraft({
      id: '10',
      name: 'Áo',
      slug: 'ao',
      sku: null,
      gtin: null,
      price: 199000,
      currency: 'VND',
      description: null,
      supplier: null,
      brand: '3',
      featured: false,
      status: 'ACTIVE',
      version: 2,
      category: [{ categoryId: '7' }],
    });
    expect(draft.categoryIds).toEqual(['7']);
    expect(draft.brandId).toBe('3');
    expect(draft.price).toBe('199000');
    expect(draft.version).toBe(2);
  });
});

describe('biến thể', () => {
  it('cần SKU và ít nhất một giá trị tuỳ chọn', () => {
    expect(validateVariantDraft(emptyVariantDraft())).toEqual(['Variant SKU is required.', 'Pick a value for at least one option.']);
  });

  it('chỉ gửi tuỳ chọn có giá trị, currency viết hoa', () => {
    const draft = { ...emptyVariantDraft(), sku: 'AO-DO-M', price: '199000', currency: 'vnd', values: { '1': 'Đỏ', '2': ' ' } };
    expect(validateVariantDraft(draft)).toEqual([]);
    expect(toVariantRequest(draft).options).toEqual([{ optionId: '1', value: 'Đỏ' }]);
    expect(toVariantRequest(draft).currency).toBe('VND');
  });
});
