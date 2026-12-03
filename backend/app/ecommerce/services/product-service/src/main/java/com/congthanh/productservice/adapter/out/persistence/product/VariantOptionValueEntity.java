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
@Table(name = "variant_option_value")
class VariantOptionValueEntity {

    @Id
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    @ToString.Exclude
    private ProductEntity product;

    @ManyToOne
    @JoinColumn(name = "variant_option_id", nullable = false)
    private VariantOptionEntity variantOption;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    @Column(nullable = false)
    private String value;
}
