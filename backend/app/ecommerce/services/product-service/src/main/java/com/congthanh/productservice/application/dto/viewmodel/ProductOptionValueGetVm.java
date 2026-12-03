package com.congthanh.productservice.application.dto.viewmodel;

public record ProductOptionValueGetVm(String id,
                                      String productOptionId,
                                      String productOptionValue,
                                      String productOptionName,
                                      int displayOrder) {
}
