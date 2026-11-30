package com.congthanh.productservice.domain.model;

import com.congthanh.commonservice.exception.BadRequestException;

public record VariantOption(Long id, String name) {

    public VariantOption {
        if (name == null || name.isBlank()) {
            throw new BadRequestException("name is required");
        }
        name = name.strip();
    }
}
