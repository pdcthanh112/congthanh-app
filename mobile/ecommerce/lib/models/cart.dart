import '../graphql/client.dart';
import 'json.dart';
import 'money.dart';
import 'product.dart';

enum CartLineIssue { insufficientStock, outOfStock, unavailable }

class CartLine {
  const CartLine({
    required this.id,
    required this.quantity,
    required this.purchasable,
    this.issue,
    this.unitPrice,
    this.lineTotal,
    this.product,
  });

  factory CartLine.fromJson(Json json) => CartLine(
    id: json.string('id'),
    quantity: json.integer('quantity'),
    purchasable: json.boolean('purchasable'),
    issue: switch (json.stringOrNull('issue')) {
      'INSUFFICIENT_STOCK' => CartLineIssue.insufficientStock,
      'OUT_OF_STOCK' => CartLineIssue.outOfStock,
      'UNAVAILABLE' => CartLineIssue.unavailable,
      _ => null,
    },
    unitPrice: Money.fromJsonOrNull(json.objectOrNull('unitPrice')),
    lineTotal: Money.fromJsonOrNull(json.objectOrNull('lineTotal')),
    product: json.objectOrNull('product') == null ? null : ProductRef.fromJson(json.object('product')),
  );

  final String id;
  final int quantity;
  final bool purchasable;
  final CartLineIssue? issue;
  final Money? unitPrice;
  final Money? lineTotal;
  final ProductRef? product;
}

class Cart {
  const Cart({required this.itemCount, required this.checkoutReady, this.subtotal, required this.lines});

  factory Cart.fromJson(Json json) => Cart(
    itemCount: json.integer('itemCount'),
    checkoutReady: json.boolean('checkoutReady'),
    subtotal: Money.fromJsonOrNull(json.objectOrNull('subtotal')),
    lines: json.list('lines', CartLine.fromJson),
  );

  static const empty = Cart(itemCount: 0, checkoutReady: false, lines: []);

  final int itemCount;
  final bool checkoutReady;

  /// Null khi giỏ trống (chưa có currency để tính).
  final Money? subtotal;
  final List<CartLine> lines;
}
