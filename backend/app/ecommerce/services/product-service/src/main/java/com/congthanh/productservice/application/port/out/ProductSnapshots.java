package com.congthanh.productservice.application.port.out;

import java.util.Optional;

public interface ProductSnapshots {

    long snapshotMicros();

    Optional<ProductSnapshot> byId(Long id);

    Optional<ProductSnapshot> bySlug(String slug);
}
