import '../graphql/client.dart';
import 'json.dart';
import 'money.dart';

class ProductRef {
  const ProductRef({required this.id, required this.name, this.slug, this.thumbnail});

  factory ProductRef.fromJson(Json json) => ProductRef(
    id: json.string('id'),
    name: json.string('name'),
    slug: json.stringOrNull('slug'),
    thumbnail: json.stringOrNull('thumbnail'),
  );

  final String id;
  final String name;
  final String? slug;
  final String? thumbnail;
}

class ProductCard extends ProductRef {
  const ProductCard({
    required super.id,
    required super.name,
    super.slug,
    super.thumbnail,
    required this.price,
    required this.originalPrice,
    required this.discountPercent,
    required this.ratingAverage,
    required this.ratingCount,
    required this.inWishlist,
  });

  factory ProductCard.fromJson(Json json) {
    final rating = json.object('ratingSummary');
    return ProductCard(
      id: json.string('id'),
      name: json.string('name'),
      slug: json.stringOrNull('slug'),
      thumbnail: json.stringOrNull('thumbnail'),
      price: Money.fromJson(json.object('price')),
      originalPrice: Money.fromJson(json.object('originalPrice')),
      discountPercent: json.integer('discountPercent'),
      ratingAverage: rating.number('average'),
      ratingCount: rating.integer('count'),
      inWishlist: json.boolean('inWishlist'),
    );
  }

  final Money price;
  final Money originalPrice;
  final int discountPercent;
  final double ratingAverage;
  final int ratingCount;
  final bool inWishlist;
}

enum StockStatus { inStock, lowStock, outOfStock, backorder, discontinued }

class Stock {
  const Stock({required this.available, required this.status});

  factory Stock.fromJson(Json json) => Stock(
    available: json.integer('available'),
    status: switch (json.string('status')) {
      'IN_STOCK' => StockStatus.inStock,
      'LOW_STOCK' => StockStatus.lowStock,
      'BACKORDER' => StockStatus.backorder,
      'DISCONTINUED' => StockStatus.discontinued,
      _ => StockStatus.outOfStock,
    },
  );

  static Stock? fromJsonOrNull(Json? json) => json == null ? null : Stock.fromJson(json);

  final int available;
  final StockStatus status;
}

class ProductAttribute {
  const ProductAttribute({this.group, required this.name, required this.value});

  factory ProductAttribute.fromJson(Json json) =>
      ProductAttribute(group: json.stringOrNull('group'), name: json.string('name'), value: json.string('value'));

  final String? group;
  final String name;
  final String value;
}

class ProductOption {
  const ProductOption({required this.id, required this.name, required this.values});

  factory ProductOption.fromJson(Json json) =>
      ProductOption(id: json.string('id'), name: json.string('name'), values: json.strings('values'));

  final String id;
  final String name;
  final List<String> values;
}

class VariantOptionValue {
  const VariantOptionValue({required this.optionId, required this.value});

  factory VariantOptionValue.fromJson(Json json) =>
      VariantOptionValue(optionId: json.string('optionId'), value: json.string('value'));

  final String optionId;
  final String value;
}

class ProductVariant {
  const ProductVariant({
    required this.id,
    required this.name,
    this.sku,
    this.price,
    this.thumbnail,
    this.images = const [],
    required this.options,
    this.stock,
  });

  factory ProductVariant.fromJson(Json json) => ProductVariant(
    id: json.string('id'),
    name: json.string('name'),
    sku: json.stringOrNull('sku'),
    price: Money.fromJsonOrNull(json.objectOrNull('price')),
    thumbnail: json.stringOrNull('thumbnail'),
    images: json.strings('images'),
    options: json.list('options', VariantOptionValue.fromJson),
    stock: Stock.fromJsonOrNull(json.objectOrNull('stock')),
  );

  final String id;
  final String name;
  final String? sku;
  final Money? price;
  final String? thumbnail;
  final List<String> images;
  final List<VariantOptionValue> options;
  final Stock? stock;
}

class ProductDetail {
  const ProductDetail({
    required this.card,
    required this.sku,
    this.description,
    required this.images,
    this.brandName,
    required this.active,
    required this.hasVariant,
    this.stock,
    required this.attributes,
    required this.options,
    required this.variants,
  });

  factory ProductDetail.fromJson(Json json) => ProductDetail(
    card: ProductCard.fromJson(json),
    sku: json.string('sku'),
    description: json.stringOrNull('description'),
    images: json.strings('images'),
    brandName: json.stringOrNull('brandName'),
    active: json.boolean('active'),
    hasVariant: json.boolean('hasVariant'),
    stock: Stock.fromJsonOrNull(json.objectOrNull('stock')),
    attributes: json.list('attributes', ProductAttribute.fromJson),
    options: json.list('options', ProductOption.fromJson),
    variants: json.list('variants', ProductVariant.fromJson),
  );

  final ProductCard card;
  final String sku;
  final String? description;
  final List<String> images;
  final String? brandName;
  final bool active;
  final bool hasVariant;
  final Stock? stock;
  final List<ProductAttribute> attributes;
  final List<ProductOption> options;
  final List<ProductVariant> variants;
}
