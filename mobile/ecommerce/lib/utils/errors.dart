import '../graphql/client.dart';
import '../l10n/generated/app_localizations.dart';

/// Mã lỗi nghiệp vụ mà message server đủ rõ để hiện thẳng cho khách.
const _userFacingCodes = {'BAD_USER_INPUT', 'CONFLICT', 'NOT_FOUND', 'FORBIDDEN', 'FAILED_PRECONDITION'};

/// Câu báo lỗi cho khách; lỗi hạ tầng không lộ chi tiết nội bộ.
String errorMessage(Object error, AppLocalizations l10n) {
  if (error is! GraphQLRequestError) return l10n.errorGeneric;
  if (error.code == 'PRICE_CHANGED') return l10n.errorPriceChanged;
  if (error.status == 0 && error.code == 'UNAVAILABLE') return l10n.errorNetwork;
  if (error.code == 'UNAVAILABLE' || error.code == 'SERVICE_UNAVAILABLE' || error.status >= 500) {
    return l10n.errorUnavailable;
  }
  if (_userFacingCodes.contains(error.code)) return error.message;
  return l10n.errorGeneric;
}
