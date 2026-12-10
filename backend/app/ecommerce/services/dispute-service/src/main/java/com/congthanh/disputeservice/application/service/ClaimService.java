package com.congthanh.disputeservice.application.service;

import com.congthanh.disputeservice.application.port.in.ClaimDesk;
import com.congthanh.disputeservice.application.port.out.ClaimRepository;
import com.congthanh.disputeservice.application.port.out.FactsStore;
import com.congthanh.disputeservice.application.port.out.Ids;
import com.congthanh.disputeservice.domain.exception.DisputeException;
import com.congthanh.disputeservice.domain.model.OrderClaim;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ClaimService implements ClaimDesk {

    static final int MAX_PAGE_SIZE = 200;

    private final ClaimRepository claims;
    private final FactsStore facts;
    private final Ids ids;
    private final TransactionTemplate tx;
    private final Clock clock;

    @Override
    public OrderClaim open(String customerId, String orderId, OrderClaim.Type type, String description) {
        boolean owned = facts.orderFacts(orderId).map(f -> customerId.equals(f.customerId())).orElse(false);
        if (!owned) {
            throw DisputeException.notFound("order " + orderId);
        }
        return tx.execute(s -> {
            if (claims.findOpenByOrder(orderId).isPresent()) {
                throw DisputeException.conflict("order " + orderId + " already has an open claim");
            }
            OrderClaim c = OrderClaim.open(ids.next(), orderId, customerId, type, description, clock.instant());
            claims.insert(c);
            return c;
        });
    }

    @Override
    public List<OrderClaim> mine(String customerId, int limit) {
        return claims.byCustomer(customerId, pageSize(limit));
    }

    @Override
    public List<OrderClaim> byStatus(OrderClaim.Status status, int limit) {
        return claims.byStatus(status, pageSize(limit));
    }

    @Override
    public OrderClaim resolve(String id, String note, String by) {
        return close(id, true, note, by);
    }

    @Override
    public OrderClaim reject(String id, String note, String by) {
        return close(id, false, note, by);
    }

    private OrderClaim close(String id, boolean resolved, String note, String by) {
        return tx.execute(s -> {
            OrderClaim c = claims.find(id).orElseThrow(() -> DisputeException.notFound("claim " + id));
            c.close(resolved, note, by, clock.instant());
            claims.update(c);
            return c;
        });
    }

    private static int pageSize(int limit) {
        if (limit <= 0) {
            throw DisputeException.invalid("limit must be positive");
        }
        return Math.min(limit, MAX_PAGE_SIZE);
    }
}
