package com.congthanh.promotionservice.application.port.out;

import com.congthanh.promotionservice.domain.model.Promotion;
import com.congthanh.promotionservice.domain.model.Redemption;

import java.util.List;
import java.util.Optional;

public interface PromotionRepository {

    Optional<Promotion> findById(Long id);

    Optional<Promotion> findByCode(String code);

    /** SELECT ... FOR UPDATE: tuần tự hoá các lượt redeem cùng một voucher. Phải gọi trong transaction. */
    Optional<Promotion> lockByCode(String code);

    Optional<Promotion> lockById(Long id);

    /** Mã khớp điều kiện (null = không lọc), id giảm dần; {@code page} đếm từ 1. */
    List<Promotion> search(Boolean active, String codePrefix, int page, int size);

    /** Số mã khớp điều kiện của {@link #search}. */
    long count(Boolean active, String codePrefix);

    /** Lưu + ghi event vào outbox cùng transaction; trả về bản có id. */
    Promotion save(Promotion promotion);

    Optional<Redemption> findRedemption(String orderId);

    int countActiveRedemptions(Long promotionId, String customerId);

    void saveRedemption(Redemption redemption);
}
