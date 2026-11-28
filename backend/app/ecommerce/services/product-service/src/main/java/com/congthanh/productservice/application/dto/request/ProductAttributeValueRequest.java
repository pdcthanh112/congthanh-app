package com.congthanh.productservice.application.dto.request;

import com.congthanh.commonservice.exception.BadRequestException;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductAttributeValueRequest {

    @NotNull
    private Long attribute;

    @NotBlank
    private String product;

    private String value;

    @Size(max = 50)
    private List<String> values;

    public List<String> rawValues() {
        boolean hasValue = value != null && !value.isBlank();
        boolean hasValues = values != null && !values.isEmpty();
        if (hasValue && hasValues) {
            throw new BadRequestException("send either value or values, not both");
        }
        if (hasValue) {
            return List.of(value);
        }
        if (hasValues) {
            return List.copyOf(values);
        }
        throw new BadRequestException("value is required");
    }
}
