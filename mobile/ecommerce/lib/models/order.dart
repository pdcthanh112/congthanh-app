import '../graphql/client.dart';
import 'json.dart';
import 'money.dart';
import 'product.dart';

class OrderSummary {
  const OrderSummary({
    required this.orderCode,
    required this.status,
    required this.itemCount,
    required this.total,
    required this.placedAt,
  });

  factory OrderSummary.fromJson(Json json) => OrderSummary(
    orderCode: json.string('orderCode'),
    status: json.string('status'),
    itemCount: json.integer('itemCount'),
    total: Money.fromJson(json.object('total')),
    placedAt: DateTime.parse(json.string('placedAt')),
  );

  final String orderCode;
  final String status;
  final int itemCount;
  final Money total;
  final DateTime placedAt;
}

class OrderLine {
  const OrderLine({
    required this.name,
    this.sku,
    required this.quantity,
    required this.unitPrice,
    required this.total,
    this.product,
  });

  factory OrderLine.fromJson(Json json) => OrderLine(
    name: json.string('name'),
    sku: json.stringOrNull('sku'),
    quantity: json.integer('quantity'),
    unitPrice: Money.fromJson(json.object('unitPrice')),
    total: Money.fromJson(json.object('total')),
    product: json.objectOrNull('product') == null ? null : ProductRef.fromJson(json.object('product')),
  );

  final String name;
  final String? sku;
  final int quantity;
  final Money unitPrice;
  final Money total;
  final ProductRef? product;
}

class OrderAddress {
  const OrderAddress({required this.fullName, required this.phone, required this.lines});

  factory OrderAddress.fromJson(Json json) => OrderAddress(
    fullName: json.string('fullName'),
    phone: json.string('phone'),
    lines: [
      json.string('line1'),
      json.stringOrNull('line2'),
      json.string('city'),
      json.stringOrNull('postalCode'),
      json.string('country'),
    ].whereType<String>().where((s) => s.isNotEmpty).join(', '),
  );

  final String fullName;
  final String phone;
  final String lines;
}

class Order {
  const Order({
    required this.orderCode,
    required this.status,
    required this.placedAt,
    this.paymentMethod,
    this.promotionCode,
    this.note,
    this.cancelReason,
    required this.subtotal,
    required this.discount,
    required this.total,
    this.shippingAddress,
    required this.lines,
  });

  factory Order.fromJson(Json json) => Order(
    orderCode: json.string('orderCode'),
    status: json.string('status'),
    placedAt: DateTime.parse(json.string('placedAt')),
    paymentMethod: json.stringOrNull('paymentMethod'),
    promotionCode: json.stringOrNull('promotionCode'),
    note: json.stringOrNull('note'),
    cancelReason: json.stringOrNull('cancelReason'),
    subtotal: Money.fromJson(json.object('subtotal')),
    discount: Money.fromJson(json.object('discount')),
    total: Money.fromJson(json.object('total')),
    shippingAddress: json.objectOrNull('shippingAddress') == null
        ? null
        : OrderAddress.fromJson(json.object('shippingAddress')),
    lines: json.list('lines', OrderLine.fromJson),
  );

  final String orderCode;
  final String status;
  final DateTime placedAt;
  final String? paymentMethod;
  final String? promotionCode;
  final String? note;
  final String? cancelReason;
  final Money subtotal;
  final Money discount;
  final Money total;
  final OrderAddress? shippingAddress;
  final List<OrderLine> lines;
}
