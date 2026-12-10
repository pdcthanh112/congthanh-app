export const formatNumber = (value: number) => {
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    compactDisplay: 'short',
    maximumFractionDigits: 1,
  }).format(value);
};

export const formatMoney = (money: { amount: number; currency: string }, locale: string) =>
  new Intl.NumberFormat(locale, { style: 'currency', currency: money.currency }).format(money.amount);

/** Số chữ số lẻ của một currency theo ISO 4217 (VND, JPY, KRW = 0). */
export const currencyDigits = (currency: string) => new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;

/** Đổi số tiền thập phân sang đơn vị nhỏ nhất (cent) theo currency, làm tròn half-up. */
export const toMinorUnits = (amount: number, currency: string) => Math.round(amount * 10 ** currencyDigits(currency));

export function getSupplierUrl(slug: string, path: string = '') {
  if (typeof window !== 'undefined') {
    const host = window.location.host;
    const protocol = window.location.protocol;
    return `${protocol}//${slug}.${host.split('.').slice(-2).join('.')}${path}`;
  }
  return `https://${slug}.mydomain.com${path}`;
}
