package com.congthanh.paymentservice.application.port.out;

import com.congthanh.paymentservice.domain.model.SavedPaymentMethod;

import java.util.List;
import java.util.Optional;

public interface SavedMethodRepository {

    List<SavedPaymentMethod> byCustomer(String customerId);

    Optional<SavedPaymentMethod> find(Long id);

    Optional<SavedPaymentMethod> findByProviderMethod(String provider, String providerMethodRef);

    boolean ownsToken(String customerId, String token);

    Optional<String> providerCustomerOf(String customerId, String provider);

    void saveProviderCustomer(String customerId, String provider, String providerCustomerRef);

    void insert(SavedPaymentMethod method);

    void delete(Long id);

    void setDefault(String customerId, Long id);
}
