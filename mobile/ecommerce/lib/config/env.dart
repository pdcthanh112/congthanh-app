class Env {
  const Env._();

  static const _gatewayUrl = String.fromEnvironment('GATEWAY_URL');
  static const _keycloakIssuer = String.fromEnvironment('KEYCLOAK_ISSUER');
  static const _keycloakClientId = String.fromEnvironment('KEYCLOAK_CLIENT_ID');

  static String get gatewayUrl => _require('GATEWAY_URL', _gatewayUrl);
  static String get graphqlUrl => '$gatewayUrl/graphql';
  static String get keycloakIssuer => _require('KEYCLOAK_ISSUER', _keycloakIssuer);
  static String get keycloakClientId => _require('KEYCLOAK_CLIENT_ID', _keycloakClientId);

  static const clientName = 'storefront-mobile';
  static const clientVersion = String.fromEnvironment('APP_VERSION', defaultValue: '1.0.0');

  static const callbackScheme = 'congthanh';

  static void validate() {
    gatewayUrl;
    keycloakIssuer;
    keycloakClientId;
  }

  static String _require(String name, String value) {
    if (value.isEmpty) {
      throw StateError('missing required define $name, run with --dart-define-from-file=env/local.json');
    }
    return value.replaceAll(RegExp(r'/+$'), '');
  }
}
