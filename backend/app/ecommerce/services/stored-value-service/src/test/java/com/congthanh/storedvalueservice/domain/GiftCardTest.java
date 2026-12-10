package com.congthanh.storedvalueservice.domain;

import com.congthanh.storedvalueservice.domain.exception.StoredValueException;
import com.congthanh.storedvalueservice.domain.model.GiftCard;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class GiftCardTest {

    private static final Instant NOW = Instant.parse("2026-12-09T00:00:00Z");
    private static final String CODE = "ABCD-EFGH-JKMN-PQRS";

    private static GiftCard card(Instant expiresAt) {
        return GiftCard.issue("gc-1", CODE, new BigDecimal("25"), "usd", "campaign-1", expiresAt, NOW);
    }

    @Test
    void fingerprintIgnoresCaseDashesAndSpaces() {
        assertThat(GiftCard.fingerprint("abcd efgh-jkmn pqrs")).isEqualTo(card(null).fingerprint());
        assertThat(card(null).last4()).isEqualTo("PQRS");
        assertThat(card(null).currency()).isEqualTo("USD");
    }

    @Test
    void redeemMarksCardUsedOnlyOnce() {
        GiftCard c = card(null);

        c.redeem("c-1", NOW);

        assertThat(c.status()).isEqualTo(GiftCard.Status.REDEEMED);
        assertThat(c.redeemedBy()).isEqualTo("c-1");
        assertThatThrownBy(() -> c.redeem("c-2", NOW))
                .isInstanceOf(StoredValueException.class)
                .extracting("kind").isEqualTo(StoredValueException.Kind.CONFLICT);
    }

    @Test
    void expiredCardCannotBeRedeemed() {
        GiftCard c = card(NOW.plus(Duration.ofDays(1)));

        assertThatThrownBy(() -> c.redeem("c-1", NOW.plus(Duration.ofDays(1))))
                .isInstanceOf(StoredValueException.class)
                .hasMessageContaining("expired");
    }

    @Test
    void shortCodeIsRejected() {
        assertThatThrownBy(() -> GiftCard.fingerprint("ABC-123"))
                .isInstanceOf(StoredValueException.class)
                .extracting("kind").isEqualTo(StoredValueException.Kind.INVALID);
    }
}
