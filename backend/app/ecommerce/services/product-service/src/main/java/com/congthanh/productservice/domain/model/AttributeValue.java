package com.congthanh.productservice.domain.model;

import java.math.BigDecimal;

public record AttributeValue(Long attributeId, String value, BigDecimal number) {
}
