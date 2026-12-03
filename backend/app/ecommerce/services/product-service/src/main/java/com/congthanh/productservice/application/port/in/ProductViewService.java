package com.congthanh.productservice.application.port.in;

import com.congthanh.productservice.application.dto.ProductViewDTO;

public interface ProductViewService {

    long getTotalViewOfProduct(Long productId);

    ProductViewDTO addProductView(Long productId, String customerId);
}
