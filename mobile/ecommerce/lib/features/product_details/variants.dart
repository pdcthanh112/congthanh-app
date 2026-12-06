import '../../models/product.dart';

typedef OptionSelection = Map<String, String>;

OptionSelection selectionOf(ProductVariant? variant) => {
  for (final o in variant?.options ?? const <VariantOptionValue>[]) o.optionId: o.value,
};

ProductVariant? findVariant(List<ProductVariant> variants, int optionCount, OptionSelection selection) {
  if (selection.length < optionCount) return null;
  for (final v in variants) {
    if (v.options.every((o) => selection[o.optionId] == o.value)) return v;
  }
  return null;
}

bool isValueAvailable(List<ProductVariant> variants, OptionSelection selection, String optionId, String value) =>
    variants.any((v) {
      final inStock = v.stock == null || v.stock!.available > 0;
      return inStock &&
          v.options.every(
            (o) => o.optionId == optionId
                ? o.value == value
                : selection[o.optionId] == null || selection[o.optionId] == o.value,
          );
    });

OptionSelection toggleOption(OptionSelection selection, String optionId, String value) {
  final next = Map.of(selection);
  if (next[optionId] == value) {
    next.remove(optionId);
  } else {
    next[optionId] = value;
  }
  return next;
}
