import '../graphql/client.dart';

/// Đọc an toàn từ JSON GraphQL; sai kiểu là lỗi hợp đồng API nên ném ngay.
extension JsonRead on Json {
  String string(String key) => this[key] as String;
  String? stringOrNull(String key) => this[key] as String?;
  int integer(String key) => (this[key] as num).toInt();
  double number(String key) => (this[key] as num).toDouble();
  bool boolean(String key) => this[key] as bool;
  Json object(String key) => this[key] as Json;
  Json? objectOrNull(String key) => this[key] as Json?;
  List<String> strings(String key) => (this[key] as List<dynamic>).cast<String>();
  List<T> list<T>(String key, T Function(Json) parse) =>
      (this[key] as List<dynamic>).map((e) => parse(e as Json)).toList(growable: false);
}
