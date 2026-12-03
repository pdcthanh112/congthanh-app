package com.congthanh.productservice.application.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductAttributeValueDTO {

    private String id;

    private String attribute;

    private String attributeId;

    private String attributeCode;

    private String product;

    private String value;

    private BigDecimal valueNumber;

    private String unit;

    private int attributeOrder;

    private String groupId;

    private String groupName;

    private Integer groupOrder;
}
