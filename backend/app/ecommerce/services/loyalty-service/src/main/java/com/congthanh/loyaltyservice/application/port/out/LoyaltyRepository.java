package com.congthanh.loyaltyservice.application.port.out;

import com.congthanh.loyaltyservice.domain.model.Member;
import com.congthanh.loyaltyservice.domain.model.PointsActivity;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface LoyaltyRepository {

    Member lock(String customerId);

    Optional<Member> find(String customerId);

    void save(Member m);

    List<PointsActivity> history(String customerId, Instant before, int limit);

    Optional<String> customerOfOrder(String orderId);

    List<String> dueForHousekeeping(Instant now, int limit);

    void markHoused(String customerId, Instant now);

    void saveRedemption(Redemption r);

    Optional<Redemption> lockRedemption(String redemptionId);

    record Redemption(String id, String customerId, String orderId, long points, String status,
                      List<Member.Allocation> allocations) {
    }
}
