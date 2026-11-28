package com.congthanh.productservice.application.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AttributeGroupRequest(@NotBlank @Size(max = 255) String name, int displayOrder) {
}
