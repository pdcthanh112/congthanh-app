package com.congthanh.productservice.domain.event;

public sealed interface ProductEvent {

    String productId();

    record ProductChanged(String productId) implements ProductEvent {
    }

    record ProductDeleted(String productId) implements ProductEvent {
    }
}
