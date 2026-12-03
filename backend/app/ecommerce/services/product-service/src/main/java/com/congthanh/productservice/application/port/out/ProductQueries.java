package com.congthanh.productservice.application.port.out;

import com.congthanh.productservice.application.dto.ProductAttributeValueDTO;
import com.congthanh.productservice.application.dto.ProductDTO;
import com.congthanh.productservice.application.dto.ProductImageDTO;
import com.congthanh.productservice.application.dto.response.ResponseWithPagination;
import com.congthanh.productservice.application.dto.viewmodel.ProductOptionCombinationGetVm;
import com.congthanh.productservice.application.dto.viewmodel.ProductOptionValueGetVm;
import com.congthanh.productservice.application.dto.viewmodel.ProductVariantVm;

import java.util.List;
import java.util.Optional;

public interface ProductQueries {

    ResponseWithPagination<ProductDTO> active(int page, int limit);

    ResponseWithPagination<ProductDTO> activeInCategory(String categoryId, int page, int limit);

    ResponseWithPagination<ProductDTO> featured(int page, int limit);

    Optional<ProductDTO> detail(Long id);


    List<ProductDTO> lookup(String keyword, int limit);

    List<ProductVariantVm> activeVariants(Long parentId);

    List<ProductOptionValueGetVm> optionValues(Long parentId);

    List<ProductOptionCombinationGetVm> usedOptionValues(Long parentId);

    List<ProductAttributeValueDTO> attributeValues(Long productId);

    List<ProductImageDTO> images(Long productId);
}
