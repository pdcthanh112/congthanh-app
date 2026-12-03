package com.congthanh.productservice.application.dto;

import com.congthanh.productservice.domain.model.enums.AttributeDataType;

import java.util.List;

public record CategoryAttributeDto(String attributeId, String code, String name, AttributeDataType dataType, String unit,
                                   List<String> options, String groupId, String groupName, boolean required,
                                   int displayOrder) {
}
