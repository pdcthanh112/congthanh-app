package com.congthanh.productservice.application.port.in;

import com.congthanh.productservice.application.dto.AttributeGroupDto;
import com.congthanh.productservice.application.dto.request.AttributeGroupRequest;

import java.util.List;

public interface AttributeGroupService {

    List<AttributeGroupDto> list();

    AttributeGroupDto create(AttributeGroupRequest request);

    AttributeGroupDto update(Long id, AttributeGroupRequest request);

    void delete(Long id);
}
