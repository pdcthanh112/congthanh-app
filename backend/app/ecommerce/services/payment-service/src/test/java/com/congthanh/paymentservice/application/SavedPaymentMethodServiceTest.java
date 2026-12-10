package com.congthanh.paymentservice.application;

import com.congthanh.paymentservice.application.port.out.SavedMethodGateway;
import com.congthanh.paymentservice.application.port.out.SavedMethodRepository;
import com.congthanh.paymentservice.application.service.SavedPaymentMethodService;
import com.congthanh.paymentservice.domain.exception.PaymentException;
import com.congthanh.paymentservice.domain.model.SavedPaymentMethod;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.support.SimpleTransactionStatus;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SavedPaymentMethodServiceTest {

    private final InMemoryRepository repo = new InMemoryRepository();
    private final FakeGateway gateway = new FakeGateway();
    private final SavedPaymentMethodService service = new SavedPaymentMethodService(repo, gateway, new DirectTransactions(),
            Clock.fixed(Instant.parse("2026-12-09T00:00:00Z"), ZoneOffset.UTC));

    @Test
    void firstCardBecomesDefaultAndSavingSameCardTwiceReturnsExisting() {
        service.startSetup("c-1");
        gateway.results.put("seti_1", new SavedMethodGateway.SetupResult(true, "cus_c-1", "pm_1", "visa", "4242", 12, 2030));

        SavedPaymentMethod first = service.confirmSetup("c-1", "seti_1");
        SavedPaymentMethod again = service.confirmSetup("c-1", "seti_1");

        assertThat(first.isDefault()).isTrue();
        assertThat(first.token()).isEqualTo("cus_c-1:pm_1");
        assertThat(again.id()).isEqualTo(first.id());
        assertThat(repo.byCustomer("c-1")).hasSize(1);
    }

    @Test
    void setupOfAnotherCustomerIsNotFound() {
        service.startSetup("c-1");
        gateway.results.put("seti_x", new SavedMethodGateway.SetupResult(true, "cus_other", "pm_9", "visa", "1111", 1, 2031));

        assertThatThrownBy(() -> service.confirmSetup("c-1", "seti_x"))
                .isInstanceOf(PaymentException.class)
                .hasMessageContaining("seti_x");
    }

    @Test
    void removingDefaultPromotesOldestRemainingCard() {
        service.startSetup("c-1");
        gateway.results.put("seti_1", new SavedMethodGateway.SetupResult(true, "cus_c-1", "pm_1", "visa", "4242", 12, 2030));
        gateway.results.put("seti_2", new SavedMethodGateway.SetupResult(true, "cus_c-1", "pm_2", "amex", "0005", 1, 2031));
        SavedPaymentMethod first = service.confirmSetup("c-1", "seti_1");
        SavedPaymentMethod second = service.confirmSetup("c-1", "seti_2");

        service.remove("c-1", first.id());

        assertThat(gateway.detached).containsExactly("pm_1");
        assertThat(repo.find(second.id()).orElseThrow().isDefault()).isTrue();
    }

    @Test
    void cannotRemoveCardOfAnotherCustomer() {
        service.startSetup("c-1");
        gateway.results.put("seti_1", new SavedMethodGateway.SetupResult(true, "cus_c-1", "pm_1", "visa", "4242", 12, 2030));
        SavedPaymentMethod card = service.confirmSetup("c-1", "seti_1");

        assertThatThrownBy(() -> service.remove("c-2", card.id())).isInstanceOf(PaymentException.class);
        assertThat(gateway.detached).isEmpty();
    }

    private static final class DirectTransactions extends TransactionTemplate {
        @Override
        public <T> T execute(org.springframework.transaction.support.TransactionCallback<T> action) {
            return action.doInTransaction(new SimpleTransactionStatus());
        }
    }

    private static final class FakeGateway implements SavedMethodGateway {
        final Map<String, SetupResult> results = new HashMap<>();
        final List<String> detached = new ArrayList<>();

        @Override
        public String provider() {
            return "stripe";
        }

        @Override
        public String createCustomer(String customerId) {
            return "cus_" + customerId;
        }

        @Override
        public String startSetup(String providerCustomerRef) {
            return "secret_" + providerCustomerRef;
        }

        @Override
        public SetupResult setupResult(String setupId) {
            return results.get(setupId);
        }

        @Override
        public void detach(String providerMethodRef) {
            detached.add(providerMethodRef);
        }
    }

    private static final class InMemoryRepository implements SavedMethodRepository {
        private final Map<Long, SavedPaymentMethod> methods = new HashMap<>();
        private final Map<String, String> customers = new HashMap<>();

        @Override
        public List<SavedPaymentMethod> byCustomer(String customerId) {
            return methods.values().stream()
                    .filter(m -> m.customerId().equals(customerId))
                    .sorted(Comparator.comparing(SavedPaymentMethod::createdAt).thenComparing(SavedPaymentMethod::id))
                    .toList();
        }

        @Override
        public Optional<SavedPaymentMethod> find(Long id) {
            return Optional.ofNullable(methods.get(id));
        }

        @Override
        public Optional<SavedPaymentMethod> findByProviderMethod(String provider, String providerMethodRef) {
            return methods.values().stream().filter(m -> m.providerMethodRef().equals(providerMethodRef)).findFirst();
        }

        @Override
        public boolean ownsToken(String customerId, String token) {
            return byCustomer(customerId).stream().anyMatch(m -> m.token().equals(token));
        }

        @Override
        public Optional<String> providerCustomerOf(String customerId, String provider) {
            return Optional.ofNullable(customers.get(customerId));
        }

        @Override
        public void saveProviderCustomer(String customerId, String provider, String providerCustomerRef) {
            customers.putIfAbsent(customerId, providerCustomerRef);
        }

        @Override
        public void insert(SavedPaymentMethod method) {
            methods.put(method.id(), method);
        }

        @Override
        public void delete(Long id) {
            methods.remove(id);
        }

        @Override
        public void setDefault(String customerId, Long id) {
            for (SavedPaymentMethod m : byCustomer(customerId)) {
                methods.put(m.id(), m.withDefault(m.id().equals(id)));
            }
        }
    }
}
