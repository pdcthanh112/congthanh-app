package com.congthanh.productservice.adapter.out.persistence.product;

import com.congthanh.productservice.adapter.out.persistence.variantoption.VariantOptionEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "variant_option_combination")
class VariantOptionCombinationEntity {

    @Id
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "variant_id", nullable = false)
    @ToString.Exclude
    private ProductEntity variant;

    @Column(name = "parent_id", nullable = false)
    private Long parentId;

    @ManyToOne
    @JoinColumn(name = "variant_option_id", nullable = false)
    private VariantOptionEntity variantOption;

    @ManyToOne
    @JoinColumn(name = "variant_option_value_id", nullable = false)
    private VariantOptionValueEntity variantOptionValue;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    public String value() {
        return variantOptionValue == null ? null : variantOptionValue.getValue();
    }
}
