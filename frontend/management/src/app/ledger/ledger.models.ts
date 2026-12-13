export const POSTING_SIDES = ['DEBIT', 'CREDIT'] as const;
export type PostingSide = (typeof POSTING_SIDES)[number];

/** Số dư một tài khoản theo một currency (ledger-service BalanceDto); số tiền là chuỗi/số thập phân, không tính float. */
export interface AccountBalance {
  account: string;
  type: string;
  currency: string;
  debits: number;
  credits: number;
  balance: number;
}

export interface TrialBalance {
  asOf: string;
  balanced: boolean;
  accounts: AccountBalance[];
}

export interface Posting {
  account: string;
  side: string;
  amount: number;
  currency: string;
}

export interface JournalEntry {
  id: string;
  sourceType: string;
  sourceId: string;
  description: string;
  bookingDate: string;
  createdBy: string;
  postings: Posting[];
}

/**
 * Bút toán tay chờ duyệt (maker/checker). Posting ở đây là domain record nên `account` có thể ra dạng `{ value }`;
 * dùng `accountCode` để đọc.
 */
export interface ManualEntry {
  id: string;
  description: string;
  bookingDate: string | null;
  postings: { account: string | { value: string }; side: string; amount: number; currency: string }[];
  maker: string;
  status: string;
  reversesEntryId: string | null;
}

export function accountCode(account: string | { value: string }): string {
  return typeof account === 'string' ? account : account.value;
}

export interface PostingDraft {
  account: string;
  side: PostingSide;
  amount: string;
  currency: string;
}

export interface ManualEntryDraft {
  description: string;
  bookingDate: string;
  postings: PostingDraft[];
}

export function emptyPosting(side: PostingSide): PostingDraft {
  return { account: '', side, amount: '', currency: '' };
}

export function emptyManualEntryDraft(): ManualEntryDraft {
  return { description: '', bookingDate: '', postings: [emptyPosting('DEBIT'), emptyPosting('CREDIT')] };
}

/** Mã tài khoản dạng `<loại>:<phần>[:...]`, khớp AccountCode ở ledger-service. */
const ACCOUNT_FORMAT = /^[a-z_]+(:[A-Za-z0-9_-]+){1,4}$/;
const AMOUNT_FORMAT = /^\d+(\.\d{1,4})?$/;
/** Đơn vị nhỏ nhất 1/10000 (NUMERIC(19,4)) để cộng không sai số float. */
const SCALE = 10_000n;

/** Đổi chuỗi tiền đã kiểm định dạng sang số nguyên đơn vị 1/10000. */
function toUnits(amount: string): bigint {
  const [whole, fraction = ''] = amount.split('.');
  return BigInt(whole) * SCALE + BigInt(fraction.padEnd(4, '0'));
}

/**
 * Kiểm bút toán tay trước khi gửi: mỗi dòng có tài khoản đúng định dạng, số tiền dương, currency ISO 4217; tổng Nợ bằng
 * tổng Có theo từng currency (ledger-service cũng kiểm lại).
 */
export function validateManualEntry(d: ManualEntryDraft): string[] {
  const errors: string[] = [];
  if (!d.description.trim()) errors.push('Description is required.');
  if (d.postings.length < 2) errors.push('An entry needs at least two lines.');
  const net = new Map<string, bigint>();
  d.postings.forEach((p, i) => {
    const row = i + 1;
    if (!ACCOUNT_FORMAT.test(p.account.trim())) errors.push(`Line ${row}: invalid account code (e.g. asset:cash:VN).`);
    const amount = p.amount.trim();
    const validAmount = AMOUNT_FORMAT.test(amount) && toUnits(amount) > 0n;
    if (!validAmount) errors.push(`Line ${row}: amount must be positive with at most 4 decimals.`);
    const currency = p.currency.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency)) errors.push(`Line ${row}: a 3-letter currency is required.`);
    if (!validAmount || !currency) return;
    const signed = p.side === 'DEBIT' ? toUnits(amount) : -toUnits(amount);
    net.set(currency, (net.get(currency) ?? 0n) + signed);
  });
  for (const [currency, diff] of net) {
    if (diff !== 0n) errors.push(`Total debits and credits for ${currency} do not match.`);
  }
  return errors;
}

/** Body cho POST /ledger/manual-entries; ngày hạch toán trống thì ledger-service lấy ngày hiện tại. */
export function toManualEntryRequest(d: ManualEntryDraft) {
  return {
    description: d.description.trim(),
    bookingDate: d.bookingDate || null,
    postings: d.postings.map((p) => ({
      account: p.account.trim(),
      side: p.side,
      amount: p.amount.trim(),
      currency: p.currency.trim().toUpperCase(),
    })),
  };
}
