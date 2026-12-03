package com.congthanh.productservice.adapter.out.persistence.product;

import com.congthanh.commonservice.model.BaseEntity;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import com.congthanh.productservice.domain.model.enums.ProductStatus;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "products")
class ProductEntity extends BaseEntity {

    @Id
    private Long id;

    @Column(nullable = false)
    private String name;

    private String slug;

    private String sku;

    private String gtin;

    @Column(name = "has_variant", nullable = false)
    private boolean hasVariant;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_id")
    @ToString.Exclude
    private ProductEntity parent;

    @OneToMany(mappedBy = "parent")
    @JsonIgnore
    @ToString.Exclude
    @Builder.Default
    private List<ProductEntity> variant = new ArrayList<>();

    @Column(name = "variant_key")
    private String variantKey;

    @Column(name = "price", precision = 19, scale = 4)
    private BigDecimal price;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "currency", length = 3, columnDefinition = "character(3)")
    private String currency;

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("displayOrder ASC")
    @ToString.Exclude
    @Builder.Default
    private List<ProductCategoryEntity> category = new ArrayList<>();

    private String supplier;

    @Column(name = "owner_id", length = 64)
    private String ownerId;

    private Long brand;

    @Column(name = "is_featured", nullable = false)
    private boolean isFeatured;

    @Column(columnDefinition = "text")
    private String description;

    private Long thumbnail;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private ProductStatus status = ProductStatus.INACTIVE;

    @OneToMany(mappedBy = "product", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonIgnore
    @ToString.Exclude
    @Builder.Default
    private Set<ProductImageEntity> image = new HashSet<>();

    @OneToMany(mappedBy = "product", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonIgnore
    @ToString.Exclude
    @Builder.Default
    private Set<ProductAttributeValueEntity> attribute = new HashSet<>();

    /** Khoá lạc quan. Null nghĩa là chưa lưu (Spring Data dùng để chọn persist thay vì merge). */
    @Version
    @Column(nullable = false)
    private Long version;

    public boolean isVariant() {
        return parent != null;
    }
}
