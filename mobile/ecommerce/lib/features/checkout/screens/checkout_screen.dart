import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:uuid/uuid.dart';

import '../../../common/widgets/custom_button.dart';
import '../../../common/widgets/custom_textfield.dart';
import '../../../config/env.dart';
import '../../../constants/theme.dart';
import '../../../graphql/client.dart';
import '../../../l10n/generated/app_localizations.dart';
import '../../../models/address.dart';
import '../../../models/checkout.dart';
import '../../../providers/cart_provider.dart';
import '../../../utils/errors.dart';
import '../../address/services/address_services.dart';
import '../services/checkout_service.dart';
import '../widgets/checkout_sections.dart';
import 'checkout_result_screen.dart';

/// Đường dẫn PayPal trả khách về app sau khi duyệt thanh toán.
final paymentReturnUrl = '${Env.callbackScheme}://payment-return';

/// Đặt hàng: chọn địa chỉ, mã giảm giá, ghi chú, phương thức PayPal.
class CheckoutScreen extends StatefulWidget {
  const CheckoutScreen({super.key});

  static const routeName = '/checkout';

  @override
  State<CheckoutScreen> createState() => _CheckoutScreenState();
}

class _CheckoutScreenState extends State<CheckoutScreen> {
  /// Một khoá cho cả màn hình: bấm đặt lại sau lỗi mạng không tạo đơn thứ hai (rule 8.2).
  final _idempotencyKey = const Uuid().v4();
  final _promotion = TextEditingController();
  final _note = TextEditingController();

  ShippingAddress? _address;
  bool _addressLoading = true;
  PromotionQuote? _quote;
  String? _promotionError;
  bool _quoting = false;
  bool _placing = false;

  @override
  void initState() {
    super.initState();
    _loadDefaultAddress();
  }

  @override
  void dispose() {
    _promotion.dispose();
    _note.dispose();
    super.dispose();
  }

  Future<void> _loadDefaultAddress() async {
    try {
      final addresses = await context.read<AddressService>().myAddresses();
      if (!mounted) return;
      setState(() => _address = addresses.where((a) => a.isDefault).firstOrNull ?? addresses.firstOrNull);
    } on Object catch (e) {
      debugPrint('cannot load addresses: $e');
    } finally {
      if (mounted) setState(() => _addressLoading = false);
    }
  }

  Future<void> _applyPromotion() async {
    final code = _promotion.text.trim();
    if (code.isEmpty) {
      setState(() {
        _quote = null;
        _promotionError = null;
      });
      return;
    }
    final l10n = AppLocalizations.of(context);
    setState(() => _quoting = true);
    try {
      final quote = await context.read<CheckoutService>().quotePromotion(code);
      if (!mounted) return;
      setState(() {
        _quote = quote.valid ? quote : null;
        _promotionError = quote.valid ? null : quote.reason ?? l10n.promotionInvalid;
      });
    } on Object catch (e) {
      if (mounted) setState(() => _promotionError = errorMessage(e, l10n));
    } finally {
      if (mounted) setState(() => _quoting = false);
    }
  }

  Future<void> _placeOrder() async {
    final l10n = AppLocalizations.of(context);
    final messenger = ScaffoldMessenger.of(context);
    final navigator = Navigator.of(context);
    final cart = context.read<CartProvider>();
    final address = _address;
    if (address == null) {
      messenger.showSnackBar(SnackBar(content: Text(l10n.addressRequired)));
      return;
    }

    setState(() => _placing = true);
    try {
      final CheckoutResult result = await context.read<CheckoutService>().checkout(
        idempotencyKey: _idempotencyKey,
        shippingAddressId: address.id,
        returnUrl: paymentReturnUrl,
        promotionCode: _quote == null ? null : _promotion.text.trim(),
        note: _note.text.trim().isEmpty ? null : _note.text.trim(),
      );
      // Giỏ đã được chốt thành đơn ở server; tải lại để badge và tab giỏ khớp.
      await cart.refresh();
      await navigator.pushReplacementNamed(CheckoutResultScreen.routeName, arguments: result);
    } on Object catch (e) {
      messenger.showSnackBar(SnackBar(content: Text(errorMessage(e, l10n))));
      // Giá đổi: tải lại giỏ để khách thấy giá mới trước khi đặt lại.
      if (e is GraphQLRequestError && e.code == 'PRICE_CHANGED') await cart.refresh();
    } finally {
      if (mounted) setState(() => _placing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final cart = context.watch<CartProvider>().cart;
    return Scaffold(
      appBar: AppBar(title: Text(l10n.checkout)),
      body: ListView(
        padding: const EdgeInsets.all(Spacing.lg),
        children: [
          AddressSection(
            address: _address,
            loading: _addressLoading,
            onChanged: (address) => setState(() => _address = address),
          ),
          const SizedBox(height: Spacing.xl),
          const PaymentSection(),
          const SizedBox(height: Spacing.xl),
          Text(l10n.promotion, style: Theme.of(context).textTheme.titleSmall),
          const SizedBox(height: Spacing.sm),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: TextField(
                  controller: _promotion,
                  textCapitalization: TextCapitalization.characters,
                  onSubmitted: (_) => _applyPromotion(),
                  decoration: InputDecoration(hintText: l10n.promotionPlaceholder, errorText: _promotionError),
                ),
              ),
              const SizedBox(width: Spacing.sm),
              OutlinedButton(onPressed: _quoting ? null : _applyPromotion, child: Text(l10n.apply)),
            ],
          ),
          const SizedBox(height: Spacing.xl),
          CustomTextField(
            controller: _note,
            label: l10n.note,
            hint: l10n.notePlaceholder,
            maxLines: 3,
            textInputAction: TextInputAction.newline,
          ),
          const SizedBox(height: Spacing.xl),
          SummarySection(cart: cart, quote: _quote),
        ],
      ),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(Spacing.lg),
          child: CustomButton(
            text: l10n.placeOrder,
            busy: _placing,
            onTap: cart.checkoutReady && _address != null ? _placeOrder : null,
          ),
        ),
      ),
    );
  }
}
