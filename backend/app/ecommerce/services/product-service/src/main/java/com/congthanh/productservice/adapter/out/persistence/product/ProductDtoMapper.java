package com.congthanh.productservice.adapter.out.persistence.product;

import com.congthanh.productservice.adapter.out.persistence.attribute.ProductAttributeEntity;
import com.congthanh.productservice.application.dto.IdText;
import com.congthanh.productservice.application.dto.ProductAttributeValueDTO;
import com.congthanh.productservice.application.dto.ProductCategoryDTO;
import com.congthanh.productservice.application.dto.ProductDTO;
import com.congthanh.productservice.application.dto.ProductImageDTO;

import java.util.Comparator;
import java.util.List;
import java.util.Objects;

final class ProductDtoMapper {

    private ProductDtoMapper() {
    }

    static ProductDTO product(ProductEntity p) {
        List<ProductImageDTO> images = p.getImage().stream()
                .sorted(Comparator.comparingInt(ProductImageEntity::getDisplayOrder).thenComparing(ProductImageEntity::getId))
                .map(ProductDtoMapper::image)
                .toList();
        String thumbnail = images.stream()
                .filter(i -> Objects.equals(i.getId(), IdText.of(p.getThumbnail())))
                .findFirst()
                .or(() -> images.stream().findFirst())
                .map(ProductImageDTO::getImagePath)
                .orElse(null);
        List<ProductAttributeValueDTO> attributes = p.getAttribute().stream()
                .sorted(ATTRIBUTE_ORDER)
                .map(ProductDtoMapper::attributeValue)
                .toList();
        List<ProductCategoryDTO> categories = p.getCategory().stream()
                .sorted(Comparator.comparingInt(ProductCategoryEntity::getDisplayOrder))
                .map(c -> new ProductCategoryDTO(IdText.of(c.getId()), IdText.of(p.getId()), c.getCategoryId(), c.getDisplayOrder()))
                .toList();
        return ProductDTO.builder()
                .id(IdText.of(p.getId()))
                .parentId(IdText.of(p.getParent() == null ? null : p.getParent().getId()))
                .name(p.getName())
                .slug(p.getSlug())
                .sku(p.getSku())
                .gtin(p.getGtin())
                .price(p.getPrice())
                .currency(p.getCurrency())
                .category(categories)
                .hasVariant(p.isHasVariant())
                .featured(p.isFeatured())
                .description(p.getDescription())
                .thumbnail(thumbnail)
                .image(images)
                .attribute(attributes)
                .supplier(p.getSupplier())
                .brand(p.getBrand() == null ? null : String.valueOf(p.getBrand()))
                .status(p.getStatus())
                .version(p.getVersion())
                .build();
    }

    static ProductImageDTO image(ProductImageEntity i) {
        return ProductImageDTO.builder()
                .id(IdText.of(i.getId()))
                .product(IdText.of(i.getProduct() == null ? null : i.getProduct().getId()))
                .imagePath(i.getImagePath())
                .displayOrder(i.getDisplayOrder())
                .isDefault(i.isDefault())
                .build();
    }

    private static final Comparator<ProductAttributeValueEntity> ATTRIBUTE_ORDER = Comparator
            .comparing((ProductAttributeValueEntity v) -> groupOrder(v.getProductAttribute()), Comparator.nullsLast(Comparator.naturalOrder()))
            .thenComparing(v -> groupName(v.getProductAttribute()), Comparator.nullsLast(Comparator.naturalOrder()))
            .thenComparingInt(v -> v.getProductAttribute().getDisplayOrder())
            .thenComparing(v -> v.getProductAttribute().getName())
            .thenComparing(ProductAttributeValueEntity::getId);

    private static Integer groupOrder(ProductAttributeEntity a) {
        return a.getGroup() == null ? null : a.getGroup().getDisplayOrder();
    }

    private static String groupName(ProductAttributeEntity a) {
        return a.getGroup() == null ? null : a.getGroup().getName();
    }

    static ProductAttributeValueDTO attributeValue(ProductAttributeValueEntity v) {
        ProductAttributeEntity a = v.getProductAttribute();
        return ProductAttributeValueDTO.builder()
                .attributeOrder(a.getDisplayOrder())
                .groupId(IdText.of(a.getGroupId()))
                .groupName(groupName(a))
                .groupOrder(groupOrder(a))
                .id(IdText.of(v.getId()))
                .attribute(a.getName())
                .attributeId(IdText.of(a.getId()))
                .attributeCode(a.getCode())
                .unit(a.getUnit())
                .product(IdText.of(v.getProduct() == null ? null : v.getProduct().getId()))
                .value(v.getValue())
                .valueNumber(v.getValueNumber())
                .build();
    }
}
