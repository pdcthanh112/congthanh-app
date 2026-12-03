package com.congthanh.orderservice.application.port.out;

import com.congthanh.orderservice.domain.model.Money;

public interface Promotions {

    DiscountQuote quote(String code, String customerId, Money subtotal);

    DiscountQuote redeem(String code, String customerId, Long orderId, Money subtotal);

    void cancelRedemption(Long orderId, String reason);

    record DiscountQuote(boolean valid, Money discount, String reason) {
    }
}
