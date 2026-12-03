package com.congthanh.productservice.application.port.out;

import java.time.Instant;

public interface ProductViews {

    Long record(Long productId, String customerId, Instant viewedAt);

    long count(Long productId);
}
