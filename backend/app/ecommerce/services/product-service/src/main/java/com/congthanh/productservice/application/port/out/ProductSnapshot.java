package com.congthanh.productservice.application.port.out;

import com.congthanh.productservice.domain.model.Specifications;
import com.congthanh.productservice.domain.model.enums.ProductStatus;

import java.math.BigDecimal;
import java.util.List;

public record ProductSnapshot(Long id, Long parentId, String name, String slug, String sku, String gtin,
                              String description, ProductStatus status, boolean featured, boolean hasVariant,
                              String supplier, Long brandId, BigDecimal price, String currency, Long thumbnailId,
                              List<Image> images, List<String> categoryIds, List<Attribute> attributes,
                              List<Option> options, List<ProductSnapshot> variants, Specifications specifications) {

    public ProductSnapshot {
        specifications = specifications == null ? Specifications.EMPTY : specifications;
        images = List.copyOf(images);
        categoryIds = List.copyOf(categoryIds);
        attributes = List.copyOf(attributes);
        options = List.copyOf(options);
        variants = List.copyOf(variants);
    }

    public record Image(Long id, String url, int displayOrder) {
    }

    public record Attribute(String code, String name, String value, BigDecimal number, String unit,
                            boolean filterable, boolean searchable, int displayOrder, String group, Integer groupOrder) {
    }

    public record Option(Long optionId, String optionName, Long valueId, String value, int valueOrder, int displayOrder) {
    }
}
