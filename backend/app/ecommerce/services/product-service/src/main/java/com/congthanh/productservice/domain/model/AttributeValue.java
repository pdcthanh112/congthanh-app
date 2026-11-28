package com.congthanh.productservice.domain.model;

import java.math.BigDecimal;

public record AttributeValue(long attributeId, String value, BigDecimal number) {
}
