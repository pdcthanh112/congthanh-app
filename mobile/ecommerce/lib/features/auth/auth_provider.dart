import 'dart:async';

import 'package:flutter/foundation.dart';

import '../../graphql/client.dart';
import 'keycloak.dart';
import 'session.dart';
import 'token_store.dart';

enum AuthStatus { loading, signedIn, signedOut }

/// Giữ phiên đăng nhập và làm cầu nối token cho [GraphQLClient].
class AuthProvider extends ChangeNotifier implements AuthBridge {
  AuthProvider({required this._keycloak, required this._store, DateTime Function()? clock})
    : _clock = clock ?? DateTime.now;

  final KeycloakAuth _keycloak;
  final TokenStore _store;
  final DateTime Function() _clock;

  StoredSession? _session;
  AuthStatus _status = AuthStatus.loading;
  Future<StoredSession?>? _refreshing;

  /// Gọi sau khi đăng nhập/đăng xuất để các provider dữ liệu tải lại theo người dùng mới.
  VoidCallback? onSessionChanged;

  AuthStatus get status => _status;
  bool get isSignedIn => _status == AuthStatus.signedIn;
  UserClaims? get user => _session?.user;

  Future<void> restore() async {
    try {
      _session = await _store.load();
    } on Object catch (e) {
      debugPrint('cannot read stored session: $e');
      _session = null;
    }
    _status = _session == null ? AuthStatus.signedOut : AuthStatus.signedIn;
    notifyListeners();
  }

  /// Mở Keycloak; trả true khi đăng nhập xong, false khi người dùng huỷ.
  Future<bool> signIn() async {
    final session = await _keycloak.authorize();
    if (session == null) return false;
    await _apply(session);
    onSessionChanged?.call();
    return true;
  }

  Future<void> signOut() async {
    final current = _session;
    await _apply(null);
    onSessionChanged?.call();
    if (current == null) return;
    try {
      await _keycloak.revoke(current);
    } on Object catch (e) {
      // Đã xoá phiên trong máy; thu hồi phía Keycloak lỗi thì phiên ở đó tự hết hạn, không chặn đăng xuất.
      debugPrint('token revoke failed: $e');
    }
  }

  @override
  Future<String?> accessToken() async {
    final current = _session;
    if (current == null) return null;
    if (!current.needsRefresh(_clock())) return current.accessToken;
    return (await _refreshOnce())?.accessToken;
  }

  @override
  Future<bool> recover() async => await _refreshOnce() != null;

  /// Gộp các lần làm mới song song thành một; thất bại thì đăng xuất.
  Future<StoredSession?> _refreshOnce() {
    final current = _session;
    if (current == null) return Future.value();
    return _refreshing ??= () async {
      try {
        final next = await _keycloak.refresh(current);
        await _apply(next);
        return next;
      } on Object catch (e) {
        debugPrint('token refresh failed, signing out: $e');
        await _apply(null);
        onSessionChanged?.call();
        return null;
      } finally {
        _refreshing = null;
      }
    }();
  }

  Future<void> _apply(StoredSession? session) async {
    _session = session;
    _status = session == null ? AuthStatus.signedOut : AuthStatus.signedIn;
    notifyListeners();
    if (session == null) {
      await _store.clear();
    } else {
      await _store.save(session);
    }
  }
}
