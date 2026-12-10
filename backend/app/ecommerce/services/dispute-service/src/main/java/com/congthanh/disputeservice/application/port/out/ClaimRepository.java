package com.congthanh.disputeservice.application.port.out;

import com.congthanh.disputeservice.domain.model.OrderClaim;

import java.util.List;
import java.util.Optional;

public interface ClaimRepository {

    Optional<OrderClaim> find(String id);

    Optional<OrderClaim> findOpenByOrder(String orderId);

    List<OrderClaim> byCustomer(String customerId, int limit);

    List<OrderClaim> byStatus(OrderClaim.Status status, int limit);

    void insert(OrderClaim claim);

    void update(OrderClaim claim);
}
