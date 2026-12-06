import 'package:intl/intl.dart';

import '../models/money.dart';

/// Định dạng tiền theo currency của chính khoản tiền và locale đang hiển thị (ADR 0029).
/// Intl không biết currency thì dùng chuỗi server đã định dạng.
String formatMoney(Money money, String locale) {
  try {
    return NumberFormat.simpleCurrency(locale: locale, name: money.currency).format(money.amount);
  } on Object {
    return money.formatted;
  }
}

/// Ngày giờ theo múi giờ của máy; server luôn trả UTC.
String formatDateTime(DateTime value, String locale) => DateFormat.yMMMd(locale).add_Hm().format(value.toLocal());
