package com.congthanh.orderservice.application.port.in;

import com.congthanh.orderservice.domain.model.Order;
import com.congthanh.orderservice.domain.model.OrderStatus;

import java.util.List;

public interface OrderQueries {

    Order get(String orderCode, Requester requester);

    List<Order> history(Requester requester, int limit);

    OrderPage search(OrderSearch criteria, Requester requester);

    CheckoutProgress progress(String orderCode, Requester requester);

    record OrderSearch(OrderStatus status, String customerId, int page, int size) {
    }

    record OrderPage(List<Order> items, long total, int page, int size) {
    }

    record CheckoutProgress(String orderCode, String orderStatus, String step, String paymentRedirectUrl,
                            String failureReason) {
    }
}
