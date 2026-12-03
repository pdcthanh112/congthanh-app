package com.congthanh.productservice.application.service;

import com.congthanh.commonservice.exception.BadRequestException;
import com.congthanh.productservice.application.dto.IdText;
import com.congthanh.productservice.application.dto.ProductViewDTO;
import com.congthanh.productservice.application.port.in.ProductViewService;
import com.congthanh.productservice.application.port.out.ProductViews;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Instant;

@Service
@RequiredArgsConstructor
public class ProductViewServiceImpl implements ProductViewService {

    private final ProductViews views;
    private final Clock clock;

    @Override
    public long getTotalViewOfProduct(Long productId) {
        return views.count(productId);
    }

    @Override
    public ProductViewDTO addProductView(Long productId, String customerId) {
        if (productId == null || customerId == null || customerId.isBlank()) {
            throw new BadRequestException("productId and customerId are required");
        }
        Instant now = clock.instant();
        Long id = views.record(productId, customerId, now);
        return ProductViewDTO.builder().id(IdText.of(id)).productId(IdText.of(productId)).customerId(customerId).viewedAt(now.toEpochMilli()).build();
    }
}
