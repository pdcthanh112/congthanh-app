import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import 'session.dart';

/// Lưu phiên trong Keychain/Keystore; không dùng SharedPreferences cho token.
class TokenStore {
  TokenStore([FlutterSecureStorage? storage]) : _storage = storage ?? const FlutterSecureStorage();

  static const _key = 'storefront.session';
  final FlutterSecureStorage _storage;

  /// Đọc phiên đã lưu; dữ liệu hỏng thì xoá và coi như chưa đăng nhập.
  Future<StoredSession?> load() async {
    final raw = await _storage.read(key: _key);
    if (raw == null) return null;
    try {
      return StoredSession.fromJson(jsonDecode(raw) as Map<String, dynamic>);
    } on Object catch (e) {
      debugPrint('stored session is corrupt, clearing: $e');
      await clear();
      return null;
    }
  }

  Future<void> save(StoredSession session) => _storage.write(key: _key, value: jsonEncode(session.toJson()));

  Future<void> clear() => _storage.delete(key: _key);
}
