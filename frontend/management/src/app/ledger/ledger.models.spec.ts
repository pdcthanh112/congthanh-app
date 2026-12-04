import { emptyManualEntryDraft, validateManualEntry } from './ledger.models';

describe('validateManualEntry', () => {
  function draft(debit: string, credit: string, creditCurrency = 'VND') {
    return {
      ...emptyManualEntryDraft(),
      description: 'Điều chỉnh',
      postings: [
        { account: 'asset:cash:VN', side: 'DEBIT' as const, amount: debit, currency: 'VND' },
        { account: 'revenue:sales:VN', side: 'CREDIT' as const, amount: credit, currency: creditCurrency },
      ],
    };
  }

  it('chấp nhận bút toán cân Nợ/Có', () => {
    expect(validateManualEntry(draft('100000', '100000.0000'))).toEqual([]);
  });

  it('báo lệch khi tổng Nợ khác tổng Có', () => {
    expect(validateManualEntry(draft('100000', '99999.9999'))).toEqual(['Tổng Nợ và tổng Có của VND chưa bằng nhau.']);
  });

  it('không cân chéo giữa hai currency', () => {
    expect(validateManualEntry(draft('100', '100', 'USD'))).toEqual([
      'Tổng Nợ và tổng Có của VND chưa bằng nhau.',
      'Tổng Nợ và tổng Có của USD chưa bằng nhau.',
    ]);
  });

  it('từ chối mã tài khoản sai định dạng và số tiền bằng 0', () => {
    const d = draft('0', '0');
    d.postings[0].account = 'cash';
    const errors = validateManualEntry(d);
    expect(errors).toContain('Dòng 1: mã tài khoản không hợp lệ (ví dụ asset:cash:VN).');
    expect(errors).toContain('Dòng 1: số tiền phải dương, tối đa 4 chữ số lẻ.');
  });
});
