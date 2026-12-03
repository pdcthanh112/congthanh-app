package com.congthanh.productservice.application.port.in;

import com.congthanh.productservice.application.dto.request.CreateVariantRequest;
import com.congthanh.productservice.application.dto.viewmodel.ProductOptionCombinationGetVm;
import com.congthanh.productservice.application.dto.viewmodel.ProductOptionValueGetVm;
import com.congthanh.productservice.application.dto.viewmodel.ProductVariantVm;
import com.congthanh.productservice.application.dto.viewmodel.VariantOptionVm;

import java.util.List;

public interface VariantOptionService {

    List<VariantOptionVm> getOptions();

    VariantOptionVm createOption(String name);

    List<ProductOptionValueGetVm> getVariantOptionValueByProduct(Long productId);

    List<ProductOptionCombinationGetVm> getVariantOptionCombinationByProduct(Long productId);

    ProductVariantVm createVariant(Long parentId, CreateVariantRequest request);
}
