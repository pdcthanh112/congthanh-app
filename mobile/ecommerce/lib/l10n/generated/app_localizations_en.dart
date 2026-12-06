// ignore: unused_import
import 'package:intl/intl.dart' as intl;

import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get appName => 'CongThanh';

  @override
  String get retry => 'Try again';

  @override
  String get errorGeneric => 'Something went wrong, please try again';

  @override
  String get errorNetwork => 'Cannot reach the server';

  @override
  String get errorUnavailable => 'The service is temporarily unavailable, please try again later';

  @override
  String get errorPriceChanged => 'Prices have changed, please review your cart';

  @override
  String get seeAll => 'See all';

  @override
  String get save => 'Save';

  @override
  String get cancel => 'Cancel';

  @override
  String get delete => 'Delete';

  @override
  String get edit => 'Edit';

  @override
  String get signIn => 'Sign in';

  @override
  String get signInHint => 'Sign in to see your cart, orders and wishlist.';

  @override
  String get tabHome => 'Home';

  @override
  String get tabSearch => 'Search';

  @override
  String get tabCart => 'Cart';

  @override
  String get tabAccount => 'Account';

  @override
  String get homeCategories => 'Categories';

  @override
  String get homeTrending => 'Trending now';

  @override
  String get homeForYou => 'Picked for you';

  @override
  String get searchPlaceholder => 'Search products, brands…';

  @override
  String get searchTrending => 'Popular searches';

  @override
  String get searchRecent => 'Recent searches';

  @override
  String searchNoResults(String keyword) {
    return 'No products found for \"$keyword\"';
  }

  @override
  String searchResults(int count) {
    return '$count products';
  }

  @override
  String get sortRelevance => 'Relevance';

  @override
  String get sortNewest => 'Newest';

  @override
  String get sortPriceAsc => 'Price: low to high';

  @override
  String get sortPriceDesc => 'Price: high to low';

  @override
  String get categoryEmpty => 'No products in this category yet';

  @override
  String get categoryNotFound => 'Category not found';

  @override
  String get productNotFound => 'Product not found';

  @override
  String get addToCart => 'Add to cart';

  @override
  String get addedToCart => 'Added to cart';

  @override
  String chooseOptions(String options) {
    return 'Choose $options';
  }

  @override
  String get outOfStock => 'Out of stock';

  @override
  String inStock(int count) {
    return '$count in stock';
  }

  @override
  String lowStock(int count) {
    return 'Only $count left';
  }

  @override
  String get productDescription => 'Description';

  @override
  String get productSpecifications => 'Specifications';

  @override
  String get productSimilar => 'Similar products';

  @override
  String get productBrand => 'Brand';

  @override
  String get productSku => 'SKU';

  @override
  String get wishlistAdd => 'Add to wishlist';

  @override
  String get wishlistRemove => 'Remove from wishlist';

  @override
  String get cartEmpty => 'Your cart is empty';

  @override
  String get goShopping => 'Start shopping';

  @override
  String get subtotal => 'Subtotal';

  @override
  String get discount => 'Discount';

  @override
  String get total => 'Total';

  @override
  String get checkout => 'Checkout';

  @override
  String get cartNotReady => 'Some items cannot be bought, fix them before checking out';

  @override
  String get cartRemove => 'Remove from cart';

  @override
  String get decrease => 'Decrease quantity';

  @override
  String get increase => 'Increase quantity';

  @override
  String get issueInsufficientStock => 'Not enough stock';

  @override
  String get issueOutOfStock => 'Out of stock';

  @override
  String get issueUnavailable => 'No longer sold';

  @override
  String get shippingAddress => 'Shipping address';

  @override
  String get paymentMethod => 'Payment';

  @override
  String get paypal => 'PayPal';

  @override
  String get paypalHint => 'You will be taken to PayPal to approve the payment.';

  @override
  String get promotion => 'Promo code';

  @override
  String get promotionPlaceholder => 'Enter code';

  @override
  String get apply => 'Apply';

  @override
  String get promotionInvalid => 'This code cannot be used';

  @override
  String get note => 'Note';

  @override
  String get notePlaceholder => 'Note for the seller (optional)';

  @override
  String get placeOrder => 'Place order';

  @override
  String get addressRequired => 'Please choose a shipping address';

  @override
  String get checkoutRejected => 'Your order was rejected';

  @override
  String get checkoutPendingReview => 'Your order is under review, we will let you know the result.';

  @override
  String get checkoutProcessing => 'Processing your order…';

  @override
  String get checkoutPaymentPending => 'Your order is waiting for payment';

  @override
  String get continuePayment => 'Continue payment';

  @override
  String get checkoutFailed => 'Order failed';

  @override
  String get checkoutSuccess => 'Order placed';

  @override
  String get viewOrder => 'View order';

  @override
  String get continueShopping => 'Continue shopping';

  @override
  String get myOrders => 'My orders';

  @override
  String get addressBook => 'Address book';

  @override
  String get wishlist => 'Wishlist';

  @override
  String get wishlistEmpty => 'No saved products yet';

  @override
  String get signOut => 'Sign out';

  @override
  String get signOutConfirm => 'Sign out of this device?';

  @override
  String orderTitle(String code) {
    return 'Order $code';
  }

  @override
  String get ordersEmpty => 'You have no orders yet';

  @override
  String orderItems(int count) {
    return '$count items';
  }

  @override
  String orderPlacedAt(String date) {
    return 'Placed $date';
  }

  @override
  String get orderShipTo => 'Ship to';

  @override
  String orderPayment(String method) {
    return 'Payment: $method';
  }

  @override
  String orderPromotion(String code) {
    return 'Promo code: $code';
  }

  @override
  String orderNote(String note) {
    return 'Note: $note';
  }

  @override
  String get orderCancel => 'Cancel order';

  @override
  String get orderCancelConfirm => 'Cancel this order?';

  @override
  String get orderCancelled => 'Order cancelled';

  @override
  String orderCancelReason(String reason) {
    return 'Cancel reason: $reason';
  }

  @override
  String get orderStatusPending => 'Processing';

  @override
  String get orderStatusReserved => 'Stock reserved';

  @override
  String get orderStatusConfirmed => 'Confirmed';

  @override
  String get orderStatusCancelled => 'Cancelled';

  @override
  String get addressEmpty => 'No addresses yet';

  @override
  String get addressAdd => 'Add address';

  @override
  String get addressEdit => 'Edit address';

  @override
  String get addressDefault => 'Default';

  @override
  String get addressSetDefault => 'Set as default';

  @override
  String get addressDeleteConfirm => 'Delete this address?';

  @override
  String get addressFullName => 'Full name';

  @override
  String get addressPhone => 'Phone number';

  @override
  String get addressLine => 'Address';

  @override
  String get addressPostalCode => 'Postal code';

  @override
  String get addressCountry => 'Country code (ISO, e.g. US)';

  @override
  String get addressMakeDefault => 'Make this my default address';

  @override
  String fieldRequired(String field) {
    return 'Please enter $field';
  }

  @override
  String get countryInvalid => 'Country code must be 2 letters';

  @override
  String get labelHome => 'Home';

  @override
  String get labelOffice => 'Office';

  @override
  String get labelOther => 'Other';
}
