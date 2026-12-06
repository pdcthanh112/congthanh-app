import '../graphql/client.dart';
import 'json.dart';

/// Số tiền hiển thị; luôn đi kèm currency của giao dịch, không mặc định USD (ADR 0029).
class Money {
  const Money({required this.amount, required this.currency, required this.formatted});

  factory Money.fromJson(Json json) =>
      Money(amount: json.number('amount'), currency: json.string('currency'), formatted: json.string('formatted'));

  static Money? fromJsonOrNull(Json? json) => json == null ? null : Money.fromJson(json);

  final double amount;
  final String currency;

  /// Chuỗi server đã định dạng (en-US), dùng khi Intl không biết currency.
  final String formatted;
}
