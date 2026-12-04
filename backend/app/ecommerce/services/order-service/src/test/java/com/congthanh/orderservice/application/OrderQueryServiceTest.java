package com.congthanh.orderservice.application;

import com.congthanh.orderservice.application.port.in.OrderQueries.OrderPage;
import com.congthanh.orderservice.application.port.in.OrderQueries.OrderSearch;
import com.congthanh.orderservice.application.port.in.Requester;
import com.congthanh.orderservice.application.port.out.OrderRepository;
import com.congthanh.orderservice.application.service.OrderQueryService;
import com.congthanh.orderservice.domain.exception.OrderException;
import com.congthanh.orderservice.domain.model.Address;
import com.congthanh.orderservice.domain.model.CheckoutDetails;
import com.congthanh.orderservice.domain.model.Money;
import com.congthanh.orderservice.domain.model.Order;
import com.congthanh.orderservice.domain.model.OrderLine;
import com.congthanh.orderservice.domain.model.OrderStatus;
import com.congthanh.orderservice.domain.model.PaymentMethod;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class OrderQueryServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-04T00:00:00Z");
    private static final Address ADDRESS = new Address("Alex Johnson", "+12125550100", "350 5th Ave", null,
            null, null, "NY", "US", "10118");
    private static final CheckoutDetails CARD = new CheckoutDetails(PaymentMethod.CARD, null, null, null);
    private static final Requester STAFF = new Requester("staff-1", true);
    private static final Requester CUSTOMER = new Requester("c-1", false);

    private final InMemoryOrders orders = new InMemoryOrders();
    private final OrderQueryService service = new OrderQueryService(orders, null);

    @Test
    void searchFiltersByCustomerAndReturnsNewestFirst() {
        orders.add(order(1L, "c-1", NOW));
        orders.add(order(2L, "c-2", NOW.plusSeconds(60)));
        orders.add(order(3L, "c-1", NOW.plusSeconds(120)));

        OrderPage page = service.search(new OrderSearch(null, "c-1", 1, 20), STAFF);

        assertThat(page.items()).extracting(Order::id).containsExactly(3L, 1L);
        assertThat(page.total()).isEqualTo(2);
    }

    @Test
    void searchClampsPageSizeToMaximum() {
        orders.add(order(1L, "c-1", NOW));

        OrderPage page = service.search(new OrderSearch(OrderStatus.PENDING, null, 0, 1_000), STAFF);

        assertThat(page.size()).isEqualTo(100);
        assertThat(page.page()).isEqualTo(1);
        assertThat(page.items()).hasSize(1);
    }

    @Test
    void searchIsForbiddenForCustomers() {
        assertThatThrownBy(() -> service.search(new OrderSearch(null, null, 1, 20), CUSTOMER))
                .isInstanceOf(OrderException.class)
                .extracting("kind").isEqualTo(OrderException.Kind.FORBIDDEN);
    }

    private static Order order(long id, String customerId, Instant placedAt) {
        return Order.place(id, "CT-" + id, customerId,
                List.of(new OrderLine("p-1", "SKU1", "T-Shirt", 1, Money.of("100", "USD"))),
                null, null, CARD, ADDRESS, null, null, "checkout-" + id, placedAt);
    }

    private static final class InMemoryOrders implements OrderRepository {
        private final List<Order> all = new ArrayList<>();

        void add(Order order) {
            all.add(order);
        }

        @Override
        public Optional<Order> findById(Long id) {
            return all.stream().filter(o -> o.id().equals(id)).findFirst();
        }

        @Override
        public Optional<Order> findByCode(String orderCode) {
            return all.stream().filter(o -> o.orderCode().equals(orderCode)).findFirst();
        }

        @Override
        public List<Order> findByCustomer(String customerId, int limit) {
            return matching(null, customerId).stream().limit(limit).toList();
        }

        @Override
        public List<Order> findPendingPlacedBefore(Instant before, int limit) {
            return List.of();
        }

        @Override
        public List<Order> search(OrderStatus status, String customerId, int page, int size) {
            return matching(status, customerId).stream().skip((long) (page - 1) * size).limit(size).toList();
        }

        @Override
        public long count(OrderStatus status, String customerId) {
            return matching(status, customerId).size();
        }

        @Override
        public void save(Order order) {
            all.removeIf(o -> o.id().equals(order.id()));
            all.add(order);
        }

        private List<Order> matching(OrderStatus status, String customerId) {
            return all.stream()
                    .filter(o -> status == null || o.status() == status)
                    .filter(o -> customerId == null || o.customerId().equals(customerId))
                    .sorted(Comparator.comparing(Order::placedAt).reversed())
                    .toList();
        }
    }
}
