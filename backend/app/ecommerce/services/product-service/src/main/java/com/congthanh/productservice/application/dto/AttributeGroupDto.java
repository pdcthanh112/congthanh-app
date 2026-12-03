package com.congthanh.productservice.application.dto;

import com.congthanh.productservice.domain.model.AttributeGroup;

public record AttributeGroupDto(String id, String name, int displayOrder) {

    public static AttributeGroupDto of(AttributeGroup g) {
        return new AttributeGroupDto(IdText.of(g.id()), g.name(), g.displayOrder());
    }
}
