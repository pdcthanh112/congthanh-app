package com.congthanh.productservice.application.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductImageDTO {

    private String id;

    private String product;

    private String imagePath;

    private int displayOrder;

    @JsonProperty("isDefault")
    private boolean isDefault;
}
