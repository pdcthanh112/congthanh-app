package com.congthanh.paymentservice.application.port.out;

public interface SavedMethodGateway {

    String provider();

    String createCustomer(String customerId);

    String startSetup(String providerCustomerRef);

    SetupResult setupResult(String setupId);

    void detach(String providerMethodRef);

    record SetupResult(boolean succeeded, String providerCustomerRef, String providerMethodRef, String brand,
                       String last4, int expMonth, int expYear) {
    }
}
