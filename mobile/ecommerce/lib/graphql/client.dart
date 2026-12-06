import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

import '../config/env.dart';
import '../constants/limits.dart';

class GraphQLRequestError implements Exception {
  GraphQLRequestError(this.message, {this.code, this.status = 0});

  final String message;
  final String? code;

  final int status;

  bool get isUnauthenticated => code == 'UNAUTHENTICATED';

  @override
  String toString() => 'GraphQLRequestError($code, $status): $message';
}

abstract interface class AuthBridge {
  Future<String?> accessToken();

  Future<bool> recover();
}

class _NoAuth implements AuthBridge {
  const _NoAuth();

  @override
  Future<String?> accessToken() async => null;

  @override
  Future<bool> recover() async => false;
}

typedef Json = Map<String, dynamic>;

/// Client GraphQL tối giản cho supergraph storefront: POST JSON, timeout, gắn token, thử lại một lần khi token hết hạn.
class GraphQLClient {
  GraphQLClient({http.Client? httpClient, this._endpoint, this._auth = const _NoAuth()})
    : _http = httpClient ?? http.Client();

  final http.Client _http;
  final String? _endpoint;
  AuthBridge _auth;

  set auth(AuthBridge value) => _auth = value;

  /// Gửi một operation; trả `data`, lỗi GraphQL hoặc HTTP ném [GraphQLRequestError].
  Future<Json> request(String document, [Json variables = const {}]) async {
    var (status, body) = await _send(document, variables);
    if (_isUnauthenticated(status, body) && await _auth.recover()) {
      (status, body) = await _send(document, variables);
    }

    final errors = body['errors'];
    final data = body['data'];
    if (errors is List && errors.isNotEmpty || data is! Json) {
      final first = errors is List && errors.isNotEmpty ? errors.first as Json : const <String, dynamic>{};
      final extensions = first['extensions'];
      final code = extensions is Json ? extensions['code'] as String? : null;
      throw GraphQLRequestError(
        first['message'] as String? ?? 'graphql http $status',
        code: code ?? (status == 401 ? 'UNAUTHENTICATED' : null),
        status: status,
      );
    }
    return data;
  }

  Future<(int, Json)> _send(String document, Json variables) async {
    final headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/graphql-response+json, application/json',
      'graphql-client-name': Env.clientName,
      'graphql-client-version': Env.clientVersion,
    };
    final token = await _auth.accessToken();
    if (token != null) headers['Authorization'] = 'Bearer $token';

    final http.Response res;
    try {
      res = await _http
          .post(
            Uri.parse(_endpoint ?? Env.graphqlUrl),
            headers: headers,
            body: jsonEncode({'query': document, 'variables': variables}),
          )
          .timeout(requestTimeout);
    } on TimeoutException {
      throw GraphQLRequestError('request timed out', code: 'UNAVAILABLE');
    } on http.ClientException catch (e) {
      throw GraphQLRequestError('network request failed: ${e.message}', code: 'UNAVAILABLE');
    }

    try {
      final decoded = jsonDecode(utf8.decode(res.bodyBytes));
      return (res.statusCode, decoded is Json ? decoded : const <String, dynamic>{});
    } on FormatException {
      return (res.statusCode, const <String, dynamic>{});
    }
  }

  static bool _isUnauthenticated(int status, Json body) {
    if (status == 401) return true;
    final errors = body['errors'];
    return errors is List &&
        errors.any(
          (e) => e is Json && e['extensions'] is Json && (e['extensions'] as Json)['code'] == 'UNAUTHENTICATED',
        );
  }
}
