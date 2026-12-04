package com.congthanh.promotionservice.application.service;

import com.congthanh.promotionservice.application.port.in.CheckoutDiscounts;
import com.congthanh.promotionservice.application.port.in.PromotionAdmin;
import com.congthanh.promotionservice.application.port.out.PromotionRepository;
import com.congthanh.promotionservice.domain.exception.PromotionException;
import com.congthanh.promotionservice.domain.model.Promotion;
import com.congthanh.promotionservice.domain.model.Quote;
import com.congthanh.promotionservice.domain.model.Redemption;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.util.Locale;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class PromotionService implements CheckoutDiscounts, PromotionAdmin {

    /** Số mã tối đa mỗi trang của danh sách backoffice. */
    private static final int MAX_PAGE_SIZE = 100;

    private final PromotionRepository promotionRepository;
    private final Clock clock;

    @Override
    @Transactional(readOnly = true)
    public Quote quote(String code, String customerId, BigDecimal subtotal, String currency) {
        Optional<Promotion> p = promotionRepository.findByCode(normalize(code));
        if (p.isEmpty()) {
            return Quote.rejected("NOT_FOUND", currency);
        }
        int uses = customerId == null ? 0 : promotionRepository.countActiveRedemptions(p.get().id(), customerId);
        return p.get().quote(subtotal, currency, uses, clock.instant());
    }

    @Override
    @Transactional
    public Quote redeem(String code, String customerId, String orderId, BigDecimal subtotal, String currency) {
        Optional<Redemption> existing = promotionRepository.findRedemption(orderId);
        if (existing.isPresent()) {
            Redemption r = existing.get();
            return r.cancelled() ? Quote.rejected("CANCELLED", currency)
                    : new Quote(true, r.discount(), r.currency(), null, r.promotionId());
        }
        Optional<Promotion> locked = promotionRepository.lockByCode(normalize(code));
        if (locked.isEmpty()) {
            return Quote.rejected("NOT_FOUND", currency);
        }
        Promotion p = locked.get();
        int uses = promotionRepository.countActiveRedemptions(p.id(), customerId);
        Quote q = p.redeem(subtotal, currency, uses, orderId, customerId, clock.instant());
        if (q.valid()) {
            promotionRepository.saveRedemption(new Redemption(p.id(), orderId, customerId, q.discount(), currency, false, clock.instant()));
            promotionRepository.save(p);
        }
        return q;
    }

    @Override
    @Transactional
    public boolean cancelRedemption(String orderId, String reason) {
        Optional<Redemption> r = promotionRepository.findRedemption(orderId);
        if (r.isEmpty() || r.get().cancelled()) {
            return false;
        }
        Promotion p = promotionRepository.lockById(r.get().promotionId())
                .orElseThrow(() -> PromotionException.notFound("promotion " + r.get().promotionId()));
        p.releaseUse(orderId, reason);
        promotionRepository.saveRedemption(r.get().cancel());
        promotionRepository.save(p);
        return true;
    }

    @Override
    @Transactional
    public Promotion create(PromotionSpec s) {
        if (promotionRepository.findByCode(normalize(s.code())).isPresent()) {
            throw PromotionException.conflict("promotion code " + s.code() + " already exists");
        }
        return promotionRepository.save(Promotion.create(s.code(), s.type(), s.rule(), s.usageLimit(), s.perCustomerLimit(),
                s.startsAt(), s.endsAt(), s.description()));
    }

    @Override
    @Transactional
    public Promotion update(Long id, PromotionSpec s) {
        Promotion p = promotionRepository.lockById(id).orElseThrow(() -> PromotionException.notFound("promotion " + id));
        p.update(s.type(), s.rule(), s.usageLimit(), s.perCustomerLimit(), s.startsAt(), s.endsAt(), s.description());
        return promotionRepository.save(p);
    }

    @Override
    @Transactional
    public void deactivate(Long id) {
        Promotion p = promotionRepository.lockById(id).orElseThrow(() -> PromotionException.notFound("promotion " + id));
        p.deactivate();
        promotionRepository.save(p);
    }

    @Override
    @Transactional(readOnly = true)
    public Promotion byId(Long id) {
        return promotionRepository.findById(id).orElseThrow(() -> PromotionException.notFound("promotion " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public Promotion byCode(String code) {
        return promotionRepository.findByCode(normalize(code)).orElseThrow(() -> PromotionException.notFound("promotion " + code));
    }

    @Override
    @Transactional(readOnly = true)
    public PromotionPage list(Boolean active, String codePrefix, int page, int size) {
        int clampedSize = Math.clamp(size, 1, MAX_PAGE_SIZE);
        int clampedPage = Math.max(page, 1);
        String prefix = codePrefix == null || codePrefix.isBlank() ? null : normalize(codePrefix);
        return new PromotionPage(promotionRepository.search(active, prefix, clampedPage, clampedSize),
                promotionRepository.count(active, prefix), clampedPage, clampedSize);
    }

    private static String normalize(String code) {
        return code == null ? "" : code.trim().toUpperCase(Locale.ROOT);
    }
}
