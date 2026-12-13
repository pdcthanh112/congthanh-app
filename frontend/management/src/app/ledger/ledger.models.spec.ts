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
    expect(validateManualEntry(draft('100000', '99999.9999'))).toEqual(['Total debits and credits for VND do not match.']);
  });

  it('không cân chéo giữa hai currency', () => {
    expect(validateManualEntry(draft('100', '100', 'USD'))).toEqual([
      'Total debits and credits for VND do not match.',
      'Total debits and credits for USD do not match.',
    ]);
  });

  it('từ chối mã tài khoản sai định dạng và số tiền bằng 0', () => {
    const d = draft('0', '0');
    d.postings[0].account = 'cash';
    const errors = validateManualEntry(d);
    expect(errors).toContain('Line 1: invalid account code (e.g. asset:cash:VN).');
    expect(errors).toContain('Line 1: amount must be positive with at most 4 decimals.');
  });
});
