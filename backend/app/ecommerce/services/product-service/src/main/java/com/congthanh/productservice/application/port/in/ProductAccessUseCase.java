package com.congthanh.productservice.application.port.in;

import com.congthanh.productservice.application.dto.Actor;

public interface ProductAccessUseCase {

    void requireModifiable(Long productId, Actor actor);
}
