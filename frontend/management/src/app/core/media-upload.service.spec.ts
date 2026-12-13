import { CATEGORY_IMAGE_MAX_BYTES, validateImageFile } from './media-upload.service';

describe('validateImageFile', () => {
  it('từ chối file không phải ảnh và ảnh quá 10 MB', () => {
    expect(validateImageFile({ type: 'application/pdf', size: 100 })).toBe('Only JPEG, PNG, WebP or AVIF images are accepted.');
    expect(validateImageFile({ type: 'image/png', size: 11 * 1024 * 1024 })).toBe('Image must be smaller than 10 MB.');
    expect(validateImageFile({ type: 'image/webp', size: 2048 })).toBeNull();
  });

  it('áp giới hạn 5 MB cho icon danh mục', () => {
    expect(validateImageFile({ type: 'image/png', size: 6 * 1024 * 1024 }, CATEGORY_IMAGE_MAX_BYTES)).toBe('Image must be smaller than 5 MB.');
    expect(validateImageFile({ type: 'image/png', size: 40 * 1024 }, CATEGORY_IMAGE_MAX_BYTES)).toBeNull();
  });
});
