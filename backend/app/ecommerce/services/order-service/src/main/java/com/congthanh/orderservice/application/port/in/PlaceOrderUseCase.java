package com.congthanh.orderservice.application.port.in;

import com.congthanh.orderservice.domain.model.Address;
import com.congthanh.orderservice.domain.model.Money;
import com.congthanh.orderservice.domain.model.OrderStatus;
import com.congthanh.orderservice.domain.model.PaymentMethod;

import java.util.List;
import java.util.Map;

public interface PlaceOrderUseCase {

    PlacedOrder place(PlaceOrderCommand command);

    record Item(String productId, int quantity) {
    }

    record PlaceOrderCommand(String customerId, List<Item> items, String promotionCode,
                             PaymentMethod paymentMethod, String paymentToken, String returnUrl, String clientIp,
                             Address shippingAddress, Address billingAddress, String note, Priced priced,
                             java.math.BigDecimal storeCredit, long loyaltyPoints) {

        public PlaceOrderCommand(String customerId, List<Item> items, String promotionCode,
                                 PaymentMethod paymentMethod, String paymentToken, String returnUrl, String clientIp,
                                 Address shippingAddress, Address billingAddress, String note, Priced priced) {
            this(customerId, items, promotionCode, paymentMethod, paymentToken, returnUrl, clientIp, shippingAddress,
                    billingAddress, note, priced, null, 0);
        }

        public PlaceOrderCommand(String customerId, List<Item> items, String promotionCode,
                                 PaymentMethod paymentMethod, String paymentToken, String returnUrl, String clientIp,
                                 Address shippingAddress, Address billingAddress, String note) {
            this(customerId, items, promotionCode, paymentMethod, paymentToken, returnUrl, clientIp,
                    shippingAddress, billingAddress, note, null);
        }
    }

    record Priced(Long orderId, Map<String, Money> unitPrices, Money shippingFee, Money tax) {
    }

    record PlacedOrder(Long orderId, String orderCode, OrderStatus status, Money total, Money discount) {
    }
}
