import 'dart:convert';
import 'dart:math';

import 'package:crypto/crypto.dart';

/// Cặp PKCE (RFC 7636) cho một lần đăng nhập.
class Pkce {
  Pkce._(this.verifier) : challenge = challengeOf(verifier);

  /// Sinh verifier ngẫu nhiên 64 ký tự từ bộ ký tự cho phép.
  factory Pkce.generate([Random? random]) {
    final rng = random ?? Random.secure();
    return Pkce._(List.generate(64, (_) => _charset[rng.nextInt(_charset.length)]).join());
  }

  static const _charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';

  final String verifier;
  final String challenge;

  /// S256: base64url(sha256(verifier)) bỏ dấu '='.
  static String challengeOf(String verifier) =>
      base64Url.encode(sha256.convert(ascii.encode(verifier)).bytes).replaceAll('=', '');

  /// Chuỗi state chống CSRF cho redirect.
  static String state([Random? random]) {
    final rng = random ?? Random.secure();
    return base64Url.encode(List.generate(16, (_) => rng.nextInt(256))).replaceAll('=', '');
  }
}
