import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:mobile/features/auth/pkce.dart';
import 'package:mobile/features/auth/session.dart';

String _jwt(Map<String, Object> payload) {
  String part(Object value) => base64Url.encode(utf8.encode(jsonEncode(value))).replaceAll('=', '');
  return '${part({'alg': 'none'})}.${part(payload)}.sig';
}

void main() {
  final issuedAt = DateTime.utc(2026, 12, 6, 10);

  test('expiry comes from expires_in and refresh happens inside the leeway', () {
    final session = StoredSession.fromTokenResponse({
      'access_token': _jwt({'sub': 'u1'}),
      'refresh_token': 'r1',
      'expires_in': 300,
    }, issuedAt: issuedAt);

    expect(session.expiresAt, issuedAt.add(const Duration(minutes: 5)));
    expect(session.needsRefresh(issuedAt.add(const Duration(minutes: 4))), isFalse);
    expect(session.needsRefresh(issuedAt.add(const Duration(minutes: 4, seconds: 31))), isTrue);
  });

  test('keeps previous refresh token when Keycloak does not rotate it', () {
    final previous = StoredSession(accessToken: 'old', refreshToken: 'r1', expiresAt: issuedAt);

    final next = StoredSession.fromTokenResponse(
      {
        'access_token': _jwt({'sub': 'u1'}),
        'expires_in': 300,
      },
      issuedAt: issuedAt,
      previous: previous,
    );

    expect(next.refreshToken, 'r1');
  });

  test('survives a round trip through storage json', () {
    final session = StoredSession(accessToken: 'a', refreshToken: 'r', idToken: 'i', expiresAt: issuedAt);

    final restored = StoredSession.fromJson(session.toJson());

    expect(restored.accessToken, 'a');
    expect(restored.refreshToken, 'r');
    expect(restored.expiresAt, issuedAt);
  });

  test('user claims prefer the id token', () {
    final session = StoredSession(
      accessToken: _jwt({'sub': 'u1'}),
      idToken: _jwt({'sub': 'u1', 'name': 'Thanh', 'email': 'thanh@example.com'}),
      expiresAt: issuedAt,
    );

    expect(session.user?.name, 'Thanh');
    expect(session.user?.email, 'thanh@example.com');
  });

  test('pkce challenge matches RFC 7636 example', () {
    expect(
      Pkce.challengeOf('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'),
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
    );
  });
}
