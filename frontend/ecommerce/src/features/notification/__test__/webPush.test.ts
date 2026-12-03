import { describe, expect, it } from 'vitest';
import { urlBase64ToUint8Array } from '../webPush';

describe('urlBase64ToUint8Array', () => {
  it('giải mã base64url không có padding', () => {
    // "hello" = aGVsbG8 (base64url, bỏ "=")
    expect(Array.from(urlBase64ToUint8Array('aGVsbG8'))).toEqual([104, 101, 108, 108, 111]);
  });

  it('đổi - và _ về + và /', () => {
    expect(Array.from(urlBase64ToUint8Array('-_8'))).toEqual([251, 255]);
  });
});
