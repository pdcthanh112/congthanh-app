import 'package:flutter_test/flutter_test.dart';
import 'package:mobile/graphql/client.dart';
import 'package:mobile/l10n/generated/app_localizations_en.dart';
import 'package:mobile/utils/errors.dart';

void main() {
  final l10n = AppLocalizationsEn();

  test('network failure maps to network message', () {
    expect(errorMessage(GraphQLRequestError('timeout', code: 'UNAVAILABLE'), l10n), l10n.errorNetwork);
  });

  test('service unavailable from server maps to unavailable message', () {
    final error = GraphQLRequestError('circuit open', code: 'UNAVAILABLE', status: 200);

    expect(errorMessage(error, l10n), l10n.errorUnavailable);
  });

  test('price change has its own message', () {
    final error = GraphQLRequestError('price changed', code: 'PRICE_CHANGED', status: 200);

    expect(errorMessage(error, l10n), l10n.errorPriceChanged);
  });

  test('business errors show the server message', () {
    final error = GraphQLRequestError('promotion SUMMER is expired', code: 'BAD_USER_INPUT', status: 200);

    expect(errorMessage(error, l10n), 'promotion SUMMER is expired');
  });

  test('unknown errors never leak internal details', () {
    final error = GraphQLRequestError('relation "orders" does not exist', code: 'INTERNAL_SERVER_ERROR', status: 200);

    expect(errorMessage(error, l10n), l10n.errorGeneric);
    expect(errorMessage(StateError('boom'), l10n), l10n.errorGeneric);
  });
}
