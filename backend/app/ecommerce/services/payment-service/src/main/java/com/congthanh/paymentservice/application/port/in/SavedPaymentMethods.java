package com.congthanh.paymentservice.application.port.in;

import com.congthanh.paymentservice.domain.model.SavedPaymentMethod;

import java.util.List;

public interface SavedPaymentMethods {

    String startSetup(String customerId);

    SavedPaymentMethod confirmSetup(String customerId, String setupId);

    List<SavedPaymentMethod> list(String customerId);

    void remove(String customerId, Long id);

    SavedPaymentMethod makeDefault(String customerId, Long id);
}
