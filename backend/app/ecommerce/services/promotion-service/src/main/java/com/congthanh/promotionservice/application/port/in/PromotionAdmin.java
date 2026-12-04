package com.congthanh.promotionservice.application.port.in;

import com.congthanh.promotionservice.domain.model.DiscountRule;
import com.congthanh.promotionservice.domain.model.Promotion;
import com.congthanh.promotionservice.domain.model.PromotionType;

import java.time.Instant;
import java.util.List;

public interface PromotionAdmin {

    Promotion create(PromotionSpec spec);

    Promotion update(Long id, PromotionSpec spec);

    void deactivate(Long id);

    Promotion byId(Long id);

    Promotion byCode(String code);

    /**
     * Danh sách mã cho backoffice, id mới nhất trước. {@code active} null là mọi trạng thái; {@code codePrefix} rỗng là
     * không lọc theo mã. Kích thước trang bị chặn trong khoảng 1..100, {@code page} đếm từ 1.
     */
    PromotionPage list(Boolean active, String codePrefix, int page, int size);

    record PromotionPage(List<Promotion> items, long total, int page, int size) {
    }

    record PromotionSpec(String code, PromotionType type, DiscountRule rule, int usageLimit, int perCustomerLimit,
                         Instant startsAt, Instant endsAt, String description) {
    }
}
