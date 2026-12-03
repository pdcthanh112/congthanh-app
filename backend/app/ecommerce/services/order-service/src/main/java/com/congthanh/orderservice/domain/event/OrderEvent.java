package com.congthanh.orderservice.domain.event;

import com.congthanh.orderservice.domain.model.Address;
import com.congthanh.orderservice.domain.model.Money;
import com.congthanh.orderservice.domain.model.OrderLine;

import java.util.List;

public sealed interface OrderEvent {

    Long orderId();

    record OrderPlaced(Long orderId, String customerId, List<OrderLine> lines, Money total,
                       String checkoutWorkflowId, Address shippingAddress) implements OrderEvent {
    }

    record OrderConfirmed(Long orderId, String paymentId, String customerId, Money total) implements OrderEvent {

        public OrderConfirmed(Long orderId, String paymentId) {
            this(orderId, paymentId, null, null);
        }
    }

    record OrderCancelled(Long orderId, String reason, String reservationId) implements OrderEvent {
    }
}
