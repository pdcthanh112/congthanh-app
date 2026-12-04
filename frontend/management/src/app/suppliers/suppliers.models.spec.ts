import { nextSupplierStatuses } from './suppliers.models';

describe('nextSupplierStatuses', () => {
  it('gian hàng chờ duyệt chỉ được duyệt hoặc đóng', () => {
    expect(nextSupplierStatuses('PENDING')).toEqual(['ACTIVE', 'CLOSED']);
  });

  it('gian hàng đã đóng không đổi trạng thái được nữa', () => {
    expect(nextSupplierStatuses('CLOSED')).toEqual([]);
  });

  it('trạng thái lạ thì không có hành động', () => {
    expect(nextSupplierStatuses('UNKNOWN')).toEqual([]);
  });
});
