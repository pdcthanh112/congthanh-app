import { validateImageFile } from './media-upload.service';

describe('validateImageFile', () => {
  it('từ chối file không phải ảnh và ảnh quá 10 MB', () => {
    expect(validateImageFile({ type: 'application/pdf', size: 100 })).toBe('Chỉ nhận ảnh JPEG, PNG, WebP hoặc AVIF.');
    expect(validateImageFile({ type: 'image/png', size: 11 * 1024 * 1024 })).toBe('Ảnh phải nhỏ hơn 10 MB.');
    expect(validateImageFile({ type: 'image/webp', size: 2048 })).toBeNull();
  });
});
