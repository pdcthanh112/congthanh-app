package com.congthanh.orderservice.application.port.out;

import com.congthanh.orderservice.domain.model.Order;
import com.congthanh.orderservice.domain.model.OrderStatus;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface OrderRepository {

    Optional<Order> findById(Long id);

    Optional<Order> findByCode(String orderCode);

    List<Order> findByCustomer(String customerId, int limit);

    List<Order> findPendingPlacedBefore(Instant before, int limit);

    List<Order> search(OrderStatus status, String customerId, int page, int size);

    long count(OrderStatus status, String customerId);

    void save(Order order);
}
