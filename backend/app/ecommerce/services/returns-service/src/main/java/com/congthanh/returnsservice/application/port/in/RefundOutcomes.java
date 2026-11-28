package com.congthanh.returnsservice.application.port.in;

public interface RefundOutcomes {

    void refunded(String returnId, String paymentId);

    void refundFailed(String returnId, String reason);
}
