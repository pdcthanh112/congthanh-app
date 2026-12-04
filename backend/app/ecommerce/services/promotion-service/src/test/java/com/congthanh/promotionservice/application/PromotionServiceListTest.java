package com.congthanh.promotionservice.application;

import com.congthanh.promotionservice.application.port.in.PromotionAdmin.PromotionPage;
import com.congthanh.promotionservice.application.port.out.PromotionRepository;
import com.congthanh.promotionservice.application.service.PromotionService;
import com.congthanh.promotionservice.domain.model.DiscountRule;
import com.congthanh.promotionservice.domain.model.Promotion;
import com.congthanh.promotionservice.domain.model.PromotionType;
import com.congthanh.promotionservice.domain.model.Redemption;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

class PromotionServiceListTest {

    private final InMemoryPromotions promotions = new InMemoryPromotions();
    private final PromotionService service = new PromotionService(promotions,
            Clock.fixed(Instant.parse("2026-12-04T00:00:00Z"), ZoneOffset.UTC));

    @Test
    void listFiltersByActiveAndCodePrefixNewestFirst() {
        promotions.add(promotion(1L, "SALE10", true));
        promotions.add(promotion(2L, "SALE20", false));
        promotions.add(promotion(3L, "SALE30", true));
        promotions.add(promotion(4L, "FREESHIP", true));

        PromotionPage page = service.list(true, " sale", 1, 20);

        assertThat(page.items()).extracting(Promotion::code).containsExactly("SALE30", "SALE10");
        assertThat(page.total()).isEqualTo(2);
    }

    @Test
    void listClampsPageAndSize() {
        promotions.add(promotion(1L, "SALE10", true));

        PromotionPage page = service.list(null, null, 0, 500);

        assertThat(page.page()).isEqualTo(1);
        assertThat(page.size()).isEqualTo(100);
        assertThat(page.items()).hasSize(1);
    }

    private static Promotion promotion(long id, String code, boolean active) {
        DiscountRule rule = new DiscountRule(DiscountRule.Kind.PERCENTAGE, BigDecimal.TEN, "VND", null, null);
        return Promotion.rehydrate(id, code, PromotionType.VOUCHER, rule, 0, 1, 0, null, null, active, null, 0);
    }

    /** Kho mã trong bộ nhớ, lọc như truy vấn thật. */
    private static final class InMemoryPromotions implements PromotionRepository {
        private final List<Promotion> all = new ArrayList<>();

        void add(Promotion promotion) {
            all.add(promotion);
        }

        @Override
        public Optional<Promotion> findById(Long id) {
            return all.stream().filter(p -> p.id().equals(id)).findFirst();
        }

        @Override
        public Optional<Promotion> findByCode(String code) {
            return all.stream().filter(p -> p.code().equals(code)).findFirst();
        }

        @Override
        public Optional<Promotion> lockByCode(String code) {
            return findByCode(code);
        }

        @Override
        public Optional<Promotion> lockById(Long id) {
            return findById(id);
        }

        @Override
        public List<Promotion> search(Boolean active, String codePrefix, int page, int size) {
            return matching(active, codePrefix).stream().skip((long) (page - 1) * size).limit(size).toList();
        }

        @Override
        public long count(Boolean active, String codePrefix) {
            return matching(active, codePrefix).size();
        }

        @Override
        public Promotion save(Promotion promotion) {
            all.add(promotion);
            return promotion;
        }

        @Override
        public Optional<Redemption> findRedemption(String orderId) {
            return Optional.empty();
        }

        @Override
        public int countActiveRedemptions(Long promotionId, String customerId) {
            return 0;
        }

        @Override
        public void saveRedemption(Redemption redemption) {
        }

        private List<Promotion> matching(Boolean active, String codePrefix) {
            return all.stream()
                    .filter(p -> active == null || p.active() == active)
                    .filter(p -> codePrefix == null || p.code().startsWith(codePrefix))
                    .sorted(Comparator.comparing(Promotion::id).reversed())
                    .toList();
        }
    }
}
