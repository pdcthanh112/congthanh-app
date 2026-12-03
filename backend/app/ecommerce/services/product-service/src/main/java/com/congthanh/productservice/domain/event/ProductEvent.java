package com.congthanh.productservice.domain.event;

public sealed interface ProductEvent {

    Long productId();

    record ProductChanged(Long productId) implements ProductEvent {
    }

    record ProductDeleted(Long productId) implements ProductEvent {
    }
}
