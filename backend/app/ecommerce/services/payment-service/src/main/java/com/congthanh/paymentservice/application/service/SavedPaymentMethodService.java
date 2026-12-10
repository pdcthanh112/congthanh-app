package com.congthanh.paymentservice.application.service;

import com.congthanh.commonservice.id.Snowflake;
import com.congthanh.paymentservice.application.port.in.SavedPaymentMethods;
import com.congthanh.paymentservice.application.port.out.SavedMethodGateway;
import com.congthanh.paymentservice.application.port.out.SavedMethodRepository;
import com.congthanh.paymentservice.domain.exception.PaymentException;
import com.congthanh.paymentservice.domain.model.SavedPaymentMethod;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;
import java.util.List;

@Service
@RequiredArgsConstructor
public class SavedPaymentMethodService implements SavedPaymentMethods {

    static final int MAX_SAVED_METHODS = 10;

    private final SavedMethodRepository repo;
    private final SavedMethodGateway gateway;
    private final TransactionTemplate tx;
    private final Clock clock;

    @Override
    public String startSetup(String customerId) {
        if (repo.byCustomer(customerId).size() >= MAX_SAVED_METHODS) {
            throw PaymentException.conflict("at most " + MAX_SAVED_METHODS + " saved payment methods are allowed");
        }

        String providerCustomer = repo.providerCustomerOf(customerId, gateway.provider()).orElseGet(() -> {
            String created = gateway.createCustomer(customerId);
            repo.saveProviderCustomer(customerId, gateway.provider(), created);
            return created;
        });
        return gateway.startSetup(providerCustomer);
    }

    @Override
    public SavedPaymentMethod confirmSetup(String customerId, String setupId) {
        if (setupId == null || setupId.isBlank()) {
            throw PaymentException.invalid("setupId is required");
        }
        String providerCustomer = repo.providerCustomerOf(customerId, gateway.provider())
                .orElseThrow(() -> PaymentException.notFound("payment method setup " + setupId));
        SavedMethodGateway.SetupResult r = gateway.setupResult(setupId);
        if (!providerCustomer.equals(r.providerCustomerRef())) {
            throw PaymentException.notFound("payment method setup " + setupId);
        }
        if (!r.succeeded()) {
            throw PaymentException.declined("payment method setup is not complete");
        }
        return tx.execute(s -> {
            var existing = repo.findByProviderMethod(gateway.provider(), r.providerMethodRef());
            if (existing.isPresent()) {
                return existing.get().requireOwnedBy(customerId);
            }
            boolean first = repo.byCustomer(customerId).isEmpty();
            SavedPaymentMethod m = new SavedPaymentMethod(Snowflake.nextId(), customerId, gateway.provider(), r.providerCustomerRef(),
                    r.providerMethodRef(), r.brand(), r.last4(), r.expMonth(), r.expYear(), first, clock.instant());
            repo.insert(m);
            return m;
        });
    }

    @Override
    public List<SavedPaymentMethod> list(String customerId) {
        return repo.byCustomer(customerId);
    }

    @Override
    public void remove(String customerId, Long id) {
        SavedPaymentMethod m = repo.find(id).orElseThrow(() -> PaymentException.notFound("saved payment method " + id))
                .requireOwnedBy(customerId);
        gateway.detach(m.providerMethodRef());
        tx.executeWithoutResult(s -> {
            repo.delete(id);
            if (m.isDefault()) {
                repo.byCustomer(customerId).stream().findFirst().ifPresent(next -> repo.setDefault(customerId, next.id()));
            }
        });
    }

    @Override
    public SavedPaymentMethod makeDefault(String customerId, Long id) {
        SavedPaymentMethod m = repo.find(id).orElseThrow(() -> PaymentException.notFound("saved payment method " + id))
                .requireOwnedBy(customerId);
        tx.executeWithoutResult(s -> repo.setDefault(customerId, id));
        return m.withDefault(true);
    }
}
