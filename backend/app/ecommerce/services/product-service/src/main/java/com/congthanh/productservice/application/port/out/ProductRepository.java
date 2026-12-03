package com.congthanh.productservice.application.port.out;

import com.congthanh.productservice.domain.model.Product;

import java.util.List;
import java.util.Optional;

public interface ProductRepository {

    Optional<Product> findById(Long id);

    List<Product> findVariants(Long parentId);

    void save(Product product);

    boolean existsSkuOnOther(String sku, Long productId);

    boolean existsSlugOnOther(String slug, Long productId);

    boolean existsGtinOnOther(String gtin, Long productId);

    boolean existsLiveVariantKey(Long parentId, String variantKey);

    void republish(Long productId);

    List<Long> idsAfter(Long after, int limit);
}
