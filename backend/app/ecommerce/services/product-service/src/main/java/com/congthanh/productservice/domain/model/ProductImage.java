package com.congthanh.productservice.domain.model;

import com.congthanh.commonservice.exception.BadRequestException;

public record ProductImage(Long mediaId, String url, int displayOrder) {

    public ProductImage {
        if (url == null || url.isBlank()) {
            throw new BadRequestException("image url is required");
        }
        if (url.length() > 1024) {
            throw new BadRequestException("image url is too long");
        }
        url = url.strip();
    }
}
