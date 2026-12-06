import 'dart:convert';

import '../../constants/limits.dart';

/// Phiên đăng nhập lưu trong secure storage.
class StoredSession {
  const StoredSession({required this.accessToken, this.refreshToken, this.idToken, required this.expiresAt});

  factory StoredSession.fromJson(Map<String, dynamic> json) => StoredSession(
    accessToken: json['accessToken'] as String,
    refreshToken: json['refreshToken'] as String?,
    idToken: json['idToken'] as String?,
    expiresAt: DateTime.parse(json['expiresAt'] as String),
  );

  /// Dựng từ phản hồi token endpoint; Keycloak có thể không xoay refresh token nên giữ cái cũ khi thiếu.
  factory StoredSession.fromTokenResponse(
    Map<String, dynamic> json, {
    required DateTime issuedAt,
    StoredSession? previous,
  }) {
    final accessToken = json['access_token'] as String;
    final expiresIn = json['expires_in'] as num?;
    return StoredSession(
      accessToken: accessToken,
      refreshToken: json['refresh_token'] as String? ?? previous?.refreshToken,
      idToken: json['id_token'] as String? ?? previous?.idToken,
      expiresAt: expiresIn != null ? issuedAt.add(Duration(seconds: expiresIn.toInt())) : _expiryOf(accessToken),
    );
  }

  final String accessToken;
  final String? refreshToken;
  final String? idToken;
  final DateTime expiresAt;

  Map<String, dynamic> toJson() => {
    'accessToken': accessToken,
    'refreshToken': refreshToken,
    'idToken': idToken,
    'expiresAt': expiresAt.toUtc().toIso8601String(),
  };

  /// Token sắp hết hạn (trong khoảng leeway) thì coi như cần làm mới.
  bool needsRefresh(DateTime now) => !now.isBefore(expiresAt.subtract(tokenRefreshLeeway));

  /// Thông tin người dùng lấy từ id token (ưu tiên) hoặc access token.
  UserClaims? get user {
    final payload = decodeJwtPayload(idToken ?? accessToken);
    final sub = payload?['sub'];
    if (payload == null || sub is! String) return null;
    String? text(Object? v) => v is String && v.isNotEmpty ? v : null;
    return UserClaims(
      sub: sub,
      name: text(payload['name']) ?? text(payload['preferred_username']),
      email: text(payload['email']),
    );
  }

  static DateTime _expiryOf(String accessToken) {
    final exp = decodeJwtPayload(accessToken)?['exp'];
    if (exp is! num) throw const FormatException('access token has no expiry');
    return DateTime.fromMillisecondsSinceEpoch(exp.toInt() * 1000, isUtc: true);
  }
}

class UserClaims {
  const UserClaims({required this.sub, this.name, this.email});

  final String sub;
  final String? name;
  final String? email;
}

/// Đọc payload JWT để hiển thị; không kiểm chữ ký (server tự kiểm khi nhận token). Trả null khi token hỏng.
Map<String, dynamic>? decodeJwtPayload(String token) {
  final parts = token.split('.');
  if (parts.length < 2) return null;
  try {
    final decoded = jsonDecode(utf8.decode(base64Url.decode(base64Url.normalize(parts[1]))));
    return decoded is Map<String, dynamic> ? decoded : null;
  } on FormatException {
    return null;
  }
}
