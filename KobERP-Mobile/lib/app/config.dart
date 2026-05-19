// Auth0 configuration — set real values below OR pass via --dart-define at build/run time.
// Run: flutter run --dart-define=AUTH0_DOMAIN=xxx --dart-define=AUTH0_CLIENT_ID=yyy --dart-define=AUTH0_AUDIENCE=zzz
class AppConfig {
  static const String auth0Domain =
      String.fromEnvironment('AUTH0_DOMAIN', defaultValue: 'dev-0fctiydjurknv8h4.us.auth0.com');
  static const String auth0ClientId =
      String.fromEnvironment('AUTH0_CLIENT_ID', defaultValue: 'SeE1Ist2GPvAz6KAXDAqafXAErPUwoxN');
  static const String auth0Audience =
      String.fromEnvironment('AUTH0_AUDIENCE', defaultValue: 'https://koberp');

  // Gateway base URL — override via --dart-define at build time
  static const String gatewayBaseUrl =
      String.fromEnvironment('GATEWAY_URL', defaultValue: 'http://10.0.2.2:8000');

  // AI service URL
  static const String aiBaseUrl =
      String.fromEnvironment('AI_URL', defaultValue: 'http://10.0.2.2:8001');
}
