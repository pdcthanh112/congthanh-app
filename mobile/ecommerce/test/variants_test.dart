import 'package:flutter_test/flutter_test.dart';
import 'package:mobile/features/product_details/variants.dart';
import 'package:mobile/models/product.dart';

ProductVariant _variant(String id, String color, String size, {int? available}) => ProductVariant(
  id: id,
  name: '$color / $size',
  options: [
    VariantOptionValue(optionId: 'color', value: color),
    VariantOptionValue(optionId: 'size', value: size),
  ],
  stock: available == null ? null : Stock(available: available, status: StockStatus.inStock),
);

void main() {
  final variants = [
    _variant('1', 'red', 'M', available: 3),
    _variant('2', 'red', 'L', available: 0),
    _variant('3', 'blue', 'L'),
  ];

  test('finds variant only when every option is chosen', () {
    expect(findVariant(variants, 2, {'color': 'red'}), isNull);
    expect(findVariant(variants, 2, {'color': 'red', 'size': 'M'})?.id, '1');
    expect(findVariant(variants, 2, {'color': 'blue', 'size': 'M'}), isNull);
  });

  test('value is unavailable when the only matching variant is out of stock', () {
    expect(isValueAvailable(variants, {'color': 'red'}, 'size', 'L'), isFalse);
    expect(isValueAvailable(variants, {'color': 'red'}, 'size', 'M'), isTrue);
  });

  test('variant without stock tracking counts as available', () {
    expect(isValueAvailable(variants, {'size': 'L'}, 'color', 'blue'), isTrue);
  });

  test('toggling the selected value clears it', () {
    final selected = toggleOption({}, 'color', 'red');

    expect(selected, {'color': 'red'});
    expect(toggleOption(selected, 'color', 'red'), isEmpty);
    expect(toggleOption(selected, 'color', 'blue'), {'color': 'blue'});
  });

  test('selection of a variant lists all its option values', () {
    expect(selectionOf(variants.first), {'color': 'red', 'size': 'M'});
    expect(selectionOf(null), isEmpty);
  });
}
