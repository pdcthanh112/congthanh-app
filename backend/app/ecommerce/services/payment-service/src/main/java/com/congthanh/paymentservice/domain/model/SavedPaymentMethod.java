package com.congthanh.paymentservice.domain.model;

import com.congthanh.paymentservice.domain.exception.PaymentException;

import java.time.Instant;
import java.util.Objects;

public record SavedPaymentMethod(Long id, String customerId, String provider, String providerCustomerRef,
                                 String providerMethodRef, String brand, String last4, int expMonth, int expYear,
                                 boolean isDefault, Instant createdAt) {

    private static final String TOKEN_PATTERN = "cus_[A-Za-z0-9]+:pm_[A-Za-z0-9_]+";

    public SavedPaymentMethod {
        Objects.requireNonNull(customerId, "customerId");
        Objects.requireNonNull(providerCustomerRef, "providerCustomerRef");
        Objects.requireNonNull(providerMethodRef, "providerMethodRef");
    }

    public String token() {
        return providerCustomerRef + ":" + providerMethodRef;
    }

    public static boolean isSavedToken(String token) {
        return token != null && token.matches(TOKEN_PATTERN);
    }

    public SavedPaymentMethod requireOwnedBy(String customer) {
        if (!customerId.equals(customer)) {
            throw PaymentException.notFound("saved payment method " + id);
        }
        return this;
    }

    public SavedPaymentMethod withDefault(boolean value) {
        return new SavedPaymentMethod(id, customerId, provider, providerCustomerRef, providerMethodRef, brand, last4,
                expMonth, expYear, value, createdAt);
    }
}
