import 'package:flutter_test/flutter_test.dart';
import 'package:mobile/models/money.dart';
import 'package:mobile/utils/format.dart';

void main() {
  test('formats money in its own currency, not USD', () {
    const money = Money(amount: 150000, currency: 'VND', formatted: '₫150,000');

    expect(formatMoney(money, 'vi'), contains('150.000'));
    expect(formatMoney(money, 'vi'), isNot(contains(r'$')));
  });

  test('uses zero decimals for JPY', () {
    const money = Money(amount: 1200, currency: 'JPY', formatted: '¥1,200');

    expect(formatMoney(money, 'en'), '¥1,200');
  });

  test('keeps two decimals for USD', () {
    const money = Money(amount: 12.5, currency: 'USD', formatted: r'$12.50');

    expect(formatMoney(money, 'en'), r'$12.50');
  });
}
