import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:mobile/graphql/client.dart';

class _FakeAuth implements AuthBridge {
  _FakeAuth(this.token, {this.recovered});

  String? token;
  final String? recovered;
  int recoverCalls = 0;

  @override
  Future<String?> accessToken() async => token;

  @override
  Future<bool> recover() async {
    recoverCalls++;
    if (recovered == null) return false;
    token = recovered;
    return true;
  }
}

http.Response _json(Object body, [int status = 200]) =>
    http.Response(jsonEncode(body), status, headers: {'content-type': 'application/json'});

void main() {
  const endpoint = 'http://gateway.test/graphql';

  test('sends client identity and bearer token', () async {
    late http.Request sent;
    final client = GraphQLClient(
      endpoint: endpoint,
      auth: _FakeAuth('t1'),
      httpClient: MockClient((req) async {
        sent = req;
        return _json({
          'data': {'ok': true},
        });
      }),
    );

    final data = await client.request('query Ok { ok }');

    expect(data['ok'], isTrue);
    expect(sent.headers['authorization'], 'Bearer t1');
    expect(sent.headers['graphql-client-name'], 'storefront-mobile');
  });

  test('retries once with a refreshed token after UNAUTHENTICATED', () async {
    final tokens = <String?>[];
    final auth = _FakeAuth('expired', recovered: 'fresh');
    final client = GraphQLClient(
      endpoint: endpoint,
      auth: auth,
      httpClient: MockClient((req) async {
        tokens.add(req.headers['authorization']);
        if (tokens.length == 1) return _json({'errors': []}, 401);
        return _json({
          'data': {'ok': true},
        });
      }),
    );

    await client.request('query Ok { ok }');

    expect(tokens, ['Bearer expired', 'Bearer fresh']);
    expect(auth.recoverCalls, 1);
  });

  test('throws the first error code from the response', () async {
    final client = GraphQLClient(
      endpoint: endpoint,
      httpClient: MockClient(
        (_) async => _json({
          'data': null,
          'errors': [
            {
              'message': 'price changed',
              'extensions': {'code': 'PRICE_CHANGED'},
            },
          ],
        }),
      ),
    );

    await expectLater(
      client.request('mutation Checkout { checkout }'),
      throwsA(isA<GraphQLRequestError>().having((e) => e.code, 'code', 'PRICE_CHANGED')),
    );
  });

  test('network failure becomes UNAVAILABLE with status 0', () async {
    final client = GraphQLClient(
      endpoint: endpoint,
      httpClient: MockClient((_) async => throw http.ClientException('connection refused')),
    );

    await expectLater(
      client.request('query Ok { ok }'),
      throwsA(
        isA<GraphQLRequestError>().having((e) => e.code, 'code', 'UNAVAILABLE').having((e) => e.status, 'status', 0),
      ),
    );
  });
}
