package com.congthanh.orderservice.application.port.in;

public interface CheckoutStepsUseCase {

    void redeemPromotion(Long orderId);

    void cancelPromotionRedemption(Long orderId, String reason);

    String reserveInventory(Long orderId);

    void releaseInventory(Long orderId, String reason);

    void commitInventory(Long orderId);

    void confirm(Long orderId, String paymentId);

    void cancel(Long orderId, String reason);
}
