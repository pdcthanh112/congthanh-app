package com.congthanh.productservice.application.port.in;

import com.congthanh.productservice.application.dto.ProductCategoryDTO;

import java.util.List;

public interface ProductCategoryService {

    List<ProductCategoryDTO> addCategoryToProduct(Long productId, String categoryId);

    List<ProductCategoryDTO> removeCategoryFromProduct(Long productId, String categoryId);
}
