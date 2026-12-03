package com.congthanh.productservice.application.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

import java.math.BigDecimal;
import java.util.List;

public record CreateVariantRequest(String name,
                                   @NotBlank String sku,
                                   String gtin,
                                   BigDecimal price,
                                   String currency,
                                   String status,
                                   @NotEmpty List<@Valid OptionSelection> options) {

    public record OptionSelection(@NotBlank String optionId, @NotBlank String value) {
    }
}
