import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:flutter_web_auth_2/flutter_web_auth_2.dart';
import 'package:http/http.dart' as http;

import '../../config/env.dart';
import '../../constants/limits.dart';
import 'pkce.dart';
import 'session.dart';

class _Discovery {
  const _Discovery({required this.authorizationEndpoint, required this.tokenEndpoint, this.revocationEndpoint});

  final Uri authorizationEndpoint;
  final Uri tokenEndpoint;
  final Uri? revocationEndpoint;
}

/// Đăng nhập Keycloak bằng Authorization Code + PKCE qua phiên trình duyệt hệ thống.
class KeycloakAuth {
  KeycloakAuth({http.Client? httpClient, DateTime Function()? clock})
    : _http = httpClient ?? http.Client(),
      _clock = clock ?? DateTime.now;

  final http.Client _http;
  final DateTime Function() _clock;
  Future<_Discovery>? _discovery;

  static const _scopes = 'openid profile email';
  static final redirectUri = '${Env.callbackScheme}://auth';

  Future<_Discovery> _loadDiscovery() {
    return _discovery ??=
        () async {
          final res = await _http
              .get(Uri.parse('${Env.keycloakIssuer}/.well-known/openid-configuration'))
              .timeout(requestTimeout);
          if (res.statusCode != 200) throw StateError('openid discovery failed with http ${res.statusCode}');
          final json = jsonDecode(res.body) as Map<String, dynamic>;
          final revocation = json['revocation_endpoint'] as String?;
          return _Discovery(
            authorizationEndpoint: Uri.parse(json['authorization_endpoint'] as String),
            tokenEndpoint: Uri.parse(json['token_endpoint'] as String),
            revocationEndpoint: revocation == null ? null : Uri.parse(revocation),
          );
        }().catchError((Object e) {
          // Lỗi mạng thì bỏ cache để lần sau tải lại.
          _discovery = null;
          throw e;
        });
  }

  /// Mở trang đăng nhập; trả null khi người dùng huỷ.
  Future<StoredSession?> authorize() async {
    final discovery = await _loadDiscovery();
    final pkce = Pkce.generate();
    final state = Pkce.state();
    final url = discovery.authorizationEndpoint.replace(
      queryParameters: {
        'response_type': 'code',
        'client_id': Env.keycloakClientId,
        'redirect_uri': redirectUri,
        'scope': _scopes,
        'state': state,
        'code_challenge': pkce.challenge,
        'code_challenge_method': 'S256',
      },
    );

    final String callback;
    try {
      callback = await FlutterWebAuth2.authenticate(
        url: url.toString(),
        callbackUrlScheme: Env.callbackScheme,
        // Phiên trình duyệt riêng: đăng xuất trong app là đủ, không còn cookie SSO tự đăng nhập lại.
        options: const FlutterWebAuth2Options(preferEphemeral: true),
      );
    } on PlatformException catch (e) {
      if (e.code == 'CANCELED') return null;
      rethrow;
    }

    final params = Uri.parse(callback).queryParameters;
    if (params['state'] != state) throw StateError('oauth state mismatch');
    final error = params['error'];
    if (error != null) throw StateError('sign in failed: $error');
    final code = params['code'];
    if (code == null) throw StateError('sign in returned no code');

    return _token(discovery, {
      'grant_type': 'authorization_code',
      'code': code,
      'redirect_uri': redirectUri,
      'code_verifier': pkce.verifier,
    });
  }

  /// Đổi refresh token lấy access token mới; ném lỗi khi phiên Keycloak đã hết.
  Future<StoredSession> refresh(StoredSession session) async {
    final refreshToken = session.refreshToken;
    if (refreshToken == null) throw StateError('session has no refresh token');
    return _token(await _loadDiscovery(), {
      'grant_type': 'refresh_token',
      'refresh_token': refreshToken,
    }, previous: session);
  }

  /// Thu hồi refresh token để kết thúc phiên phía Keycloak.
  Future<void> revoke(StoredSession session) async {
    final refreshToken = session.refreshToken;
    final endpoint = (await _loadDiscovery()).revocationEndpoint;
    if (refreshToken == null || endpoint == null) return;
    await _http
        .post(
          endpoint,
          body: {'client_id': Env.keycloakClientId, 'token': refreshToken, 'token_type_hint': 'refresh_token'},
        )
        .timeout(requestTimeout);
  }

  Future<StoredSession> _token(_Discovery discovery, Map<String, String> form, {StoredSession? previous}) async {
    final issuedAt = _clock();
    final res = await _http
        .post(discovery.tokenEndpoint, body: {'client_id': Env.keycloakClientId, ...form})
        .timeout(requestTimeout);
    if (res.statusCode != 200) throw StateError('token endpoint returned http ${res.statusCode}');
    return StoredSession.fromTokenResponse(
      jsonDecode(res.body) as Map<String, dynamic>,
      issuedAt: issuedAt,
      previous: previous,
    );
  }
}
