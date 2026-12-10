package com.congthanh.disputeservice.domain;

import com.congthanh.disputeservice.domain.exception.DisputeException;
import com.congthanh.disputeservice.domain.model.OrderClaim;
import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class OrderClaimTest {

    private static final Instant NOW = Instant.parse("2026-12-09T00:00:00Z");

    @Test
    void opensWithTrimmedDescription() {
        OrderClaim c = OrderClaim.open("1", "o-1", "c-1", OrderClaim.Type.DAMAGED, "  box arrived crushed  ", NOW);

        assertThat(c.status()).isEqualTo(OrderClaim.Status.OPEN);
        assertThat(c.description()).isEqualTo("box arrived crushed");
    }

    @Test
    void rejectsTooShortDescription() {
        assertThatThrownBy(() -> OrderClaim.open("1", "o-1", "c-1", OrderClaim.Type.OTHER, "bad", NOW))
                .isInstanceOf(DisputeException.class);
    }

    @Test
    void closingTwiceIsConflict() {
        OrderClaim c = OrderClaim.open("1", "o-1", "c-1", OrderClaim.Type.NOT_RECEIVED, "parcel never arrived", NOW);
        c.close(true, "refunded in full", "staff-1", NOW);

        assertThat(c.status()).isEqualTo(OrderClaim.Status.RESOLVED);
        assertThatThrownBy(() -> c.close(false, "again", "staff-1", NOW))
                .isInstanceOf(DisputeException.class)
                .extracting(e -> ((DisputeException) e).kind())
                .isEqualTo(DisputeException.Kind.CONFLICT);
    }

    @Test
    void closingRequiresNote() {
        OrderClaim c = OrderClaim.open("1", "o-1", "c-1", OrderClaim.Type.WRONG_ITEM, "received a blue one", NOW);

        assertThatThrownBy(() -> c.close(false, " ", "staff-1", NOW)).isInstanceOf(DisputeException.class);
    }
}
