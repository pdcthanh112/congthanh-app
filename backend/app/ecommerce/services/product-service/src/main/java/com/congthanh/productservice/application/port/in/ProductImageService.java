package com.congthanh.productservice.application.port.in;

import com.congthanh.productservice.application.dto.ProductImageDTO;

import java.util.List;

public interface ProductImageService {

    List<ProductImageDTO> getImageByProduct(Long productId);

    ProductImageDTO addProductImage(ProductImageDTO image);

    void deleteProductImage(Long productId, Long imageId);
}
