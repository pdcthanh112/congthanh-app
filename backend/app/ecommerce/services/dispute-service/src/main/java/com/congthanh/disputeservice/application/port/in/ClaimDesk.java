package com.congthanh.disputeservice.application.port.in;

import com.congthanh.disputeservice.domain.model.OrderClaim;

import java.util.List;

public interface ClaimDesk {

    OrderClaim open(String customerId, String orderId, OrderClaim.Type type, String description);

    List<OrderClaim> mine(String customerId, int limit);

    List<OrderClaim> byStatus(OrderClaim.Status status, int limit);

    OrderClaim resolve(String id, String note, String by);

    OrderClaim reject(String id, String note, String by);
}
