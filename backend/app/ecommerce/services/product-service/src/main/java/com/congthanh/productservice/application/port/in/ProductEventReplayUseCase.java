package com.congthanh.productservice.application.port.in;

public interface ProductEventReplayUseCase {

    Result replayAll();

    record Result(int published, int failed) {
    }
}
