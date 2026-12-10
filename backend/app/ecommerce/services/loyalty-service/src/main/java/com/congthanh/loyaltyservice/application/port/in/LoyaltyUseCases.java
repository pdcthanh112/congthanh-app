package com.congthanh.loyaltyservice.application.port.in;

import com.congthanh.loyaltyservice.domain.model.Lot;
import com.congthanh.loyaltyservice.domain.model.PointsActivity;
import com.congthanh.loyaltyservice.domain.model.Tier;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public interface LoyaltyUseCases {

    Summary summary(String customerId);

    List<PointsActivity> history(String customerId, Instant before, int limit);

    void orderConfirmed(String orderId, String customerId, BigDecimal total, String currency);

    void orderDelivered(String orderId, Instant at);

    void refunded(String orderId, BigDecimal amount, String currency, String reason);

    void orderCancelled(String orderId);

    BigDecimal reserve(String redemptionId, String customerId, String orderId, long points, String currency);

    void commit(String redemptionId);

    void release(String redemptionId);

    int housekeeping();

    record Summary(String customerId, Tier tier, long available, long pending, BigDecimal availableValue,
                   String currency, List<Lot> lots) {
    }
}
