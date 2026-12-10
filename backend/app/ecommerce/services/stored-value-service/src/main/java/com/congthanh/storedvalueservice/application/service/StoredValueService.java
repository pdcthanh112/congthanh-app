package com.congthanh.storedvalueservice.application.service;

import com.congthanh.storedvalueservice.application.port.in.StoredValueUseCases;
import com.congthanh.storedvalueservice.application.port.out.GiftCardCodes;
import com.congthanh.storedvalueservice.application.port.out.Ids;
import com.congthanh.storedvalueservice.application.port.out.StoredValueRepository;
import com.congthanh.storedvalueservice.domain.exception.StoredValueException;
import com.congthanh.storedvalueservice.domain.model.Account;
import com.congthanh.storedvalueservice.domain.model.GiftCard;
import com.congthanh.storedvalueservice.domain.model.Hold;
import com.congthanh.storedvalueservice.domain.model.Movement;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class StoredValueService implements StoredValueUseCases {
    private static final int MAX_PAGE_SIZE = 500;
    private static final int EXPIRED_HOLD_BATCH = 200;

    static final Duration HOLD_TTL = Duration.ofHours(2);
    /** Lý do của movement khi khách nhập mã thẻ quà tặng; ledger chuyển nợ thẻ chưa dùng sang store credit. */
    static final String GIFT_CARD_REASON = "GIFT_CARD_REDEMPTION";
    static final Set<String> CREDIT_REASONS = Set.of("RETURN_REFUND", "GOODWILL", "ADJUSTMENT", "REFERRAL_REWARD");

    private final StoredValueRepository repo;
    private final Ids ids;
    private final GiftCardCodes codes;
    private final TransactionTemplate tx;
    private final Clock clock;

    @Override
    public List<Account> accounts(String customerId) {
        return repo.byCustomer(customerId);
    }

    @Override
    public List<Movement> history(String accountId, int limit) {
        return repo.history(accountId, Math.clamp(limit, 1, MAX_PAGE_SIZE));
    }

    @Override
    public Movement credit(String customerId, BigDecimal amount, String currency, String reason, String reference) {
        if (reason == null || !CREDIT_REASONS.contains(reason)) {
            throw StoredValueException.invalid("credit reason must be one of " + CREDIT_REASONS);
        }
        return tx.execute(s -> {
            var done = repo.findMovement(Movement.Type.CREDIT, reference);
            if (done.isPresent()) {
                return done.get();
            }
            Account a = repo.lockAccount(customerId, Account.Kind.STORE_CREDIT, currency)
                    .orElseGet(() -> Account.open(ids.next(), customerId, Account.Kind.STORE_CREDIT, currency, clock.instant()));
            Movement m = a.credit(amount, reason, reference, clock.instant());
            repo.save(a);
            return m;
        });
    }

    @Override
    public Movement hold(String customerId, String holdId, String orderId, BigDecimal amount, String currency) {
        return tx.execute(s -> {
            var done = repo.findMovement(Movement.Type.HOLD, holdId);
            if (done.isPresent()) {
                return done.get();
            }
            Account a = repo.lockAccount(customerId, Account.Kind.STORE_CREDIT, currency)
                    .orElseThrow(() -> StoredValueException.insufficient("customer has no store credit in " + currency));
            Movement m = a.hold(holdId, orderId, amount, clock.instant());
            repo.save(a);
            repo.saveHold(new Hold(holdId, a.id(), orderId, m.amount(), Hold.Status.HELD, clock.instant().plus(HOLD_TTL)));
            return m;
        });
    }

    @Override
    public void capture(String holdId) {
        tx.executeWithoutResult(s -> {
            Hold h = repo.lockHold(holdId).orElseThrow(() -> StoredValueException.notFound("hold " + holdId));
            if (h.status() == Hold.Status.CAPTURED) {
                return;
            }
            Hold captured = h.captured();
            Account a = repo.lockAccountById(h.accountId()).orElseThrow();
            a.capture(h, clock.instant());
            repo.save(a);
            repo.saveHold(captured);
        });
    }

    @Override
    public void release(String holdId, String reason) {
        tx.executeWithoutResult(s -> {
            var found = repo.lockHold(holdId);
            if (found.isEmpty() || found.get().status() == Hold.Status.RELEASED) {
                return; // bù trừ trước khi hold kịp tạo, hoặc đã trả
            }
            Hold h = found.get();
            Hold released = h.released();
            Account a = repo.lockAccountById(h.accountId()).orElseThrow();
            a.release(h, reason, clock.instant());
            repo.save(a);
            repo.saveHold(released);
        });
    }

    @Override
    public void setFrozen(String accountId, boolean frozen) {
        tx.executeWithoutResult(s -> {
            Account a = repo.lockAccountById(accountId)
                    .orElseThrow(() -> StoredValueException.notFound("account " + accountId));
            if (frozen) {
                a.freeze();
            } else {
                a.unfreeze();
            }
            repo.save(a);
        });
    }

    @Override
    public IssuedGiftCard issueGiftCard(BigDecimal amount, String currency, String reference, Instant expiresAt) {
        return tx.execute(s -> {
            var existing = repo.findGiftCardByReference(reference);
            if (existing.isPresent()) {
                return new IssuedGiftCard(existing.get(), null);
            }
            String code = codes.next();
            GiftCard card = GiftCard.issue(ids.next(), code, amount, currency, reference, expiresAt, clock.instant());
            repo.saveGiftCard(card);
            return new IssuedGiftCard(card, code);
        });
    }

    @Override
    public Movement redeemGiftCard(String customerId, String code) {
        String fingerprint = GiftCard.fingerprint(code);
        return tx.execute(s -> {
            // Không nói rõ mã sai hay không tồn tại để không giúp dò mã.
            GiftCard card = repo.lockGiftCard(fingerprint)
                    .orElseThrow(() -> StoredValueException.notFound("gift card code is not valid"));
            card.redeem(customerId, clock.instant());
            Account a = repo.lockAccount(customerId, Account.Kind.STORE_CREDIT, card.currency())
                    .orElseGet(() -> Account.open(ids.next(), customerId, Account.Kind.STORE_CREDIT, card.currency(), clock.instant()));
            Movement m = a.credit(card.amount(), GIFT_CARD_REASON, "gift-card:" + card.id(), clock.instant());
            repo.saveGiftCard(card);
            repo.save(a);
            return m;
        });
    }

    @Override
    public int releaseExpired() {
        List<Hold> expired = repo.expiredHolds(clock.instant(), EXPIRED_HOLD_BATCH);
        expired.forEach(h -> release(h.id(), "EXPIRED"));
        return expired.size();
    }
}
