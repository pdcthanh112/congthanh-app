package com.congthanh.productservice.application.port.in;

import com.congthanh.productservice.application.dto.CategoryAttributeDto;
import com.congthanh.productservice.application.dto.request.CategoryAttributeRequest;

import java.util.List;

public interface CategoryAttributeService {

    List<CategoryAttributeDto> template(String categoryId);

    List<CategoryAttributeDto> replace(String categoryId, CategoryAttributeRequest request);
}
