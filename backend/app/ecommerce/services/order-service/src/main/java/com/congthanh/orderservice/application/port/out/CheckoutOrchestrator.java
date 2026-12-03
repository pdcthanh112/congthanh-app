package com.congthanh.orderservice.application.port.out;

import com.congthanh.orderservice.domain.model.Order;

import java.util.Optional;

public interface CheckoutOrchestrator {

    void start(Order order);

    Optional<Progress> progress(Long orderId);

    void requestCancel(Long orderId, String reason);

    record Progress(String step, String paymentRedirectUrl, String failureReason) {
    }
}
