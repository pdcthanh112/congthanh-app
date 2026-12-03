package com.congthanh.productservice.application.port.in;

import com.congthanh.productservice.application.dto.ProductAttributeValueDTO;
import com.congthanh.productservice.application.dto.request.ProductAttributeValueRequest;

import java.util.List;

public interface ProductAttributeValueService {

    List<ProductAttributeValueDTO> getAttributeByProduct(Long productId);

    List<ProductAttributeValueDTO> createAttributeValue(ProductAttributeValueRequest request);

    List<ProductAttributeValueDTO> updateAttributeValue(ProductAttributeValueRequest request);

    void deleteAttributeValue(Long productId, Long attributeId);
}
