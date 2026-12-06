import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mobile/common/widgets/state_views.dart';
import 'package:mobile/graphql/client.dart';
import 'package:mobile/l10n/generated/app_localizations.dart';

Widget _localized(Widget child) => MaterialApp(
  locale: const Locale('vi'),
  localizationsDelegates: AppLocalizations.localizationsDelegates,
  supportedLocales: AppLocalizations.supportedLocales,
  home: Scaffold(body: child),
);

void main() {
  testWidgets('error view shows network message and retries on tap', (tester) async {
    var retries = 0;
    await tester.pumpWidget(
      _localized(
        ErrorView(
          error: GraphQLRequestError('offline', code: 'UNAVAILABLE'),
          onRetry: () => retries++,
        ),
      ),
    );

    final l10n = AppLocalizations.of(tester.element(find.byType(ErrorView)));
    expect(find.text(l10n.errorNetwork), findsOneWidget);

    await tester.tap(find.text(l10n.retry));
    expect(retries, 1);
  });
}
