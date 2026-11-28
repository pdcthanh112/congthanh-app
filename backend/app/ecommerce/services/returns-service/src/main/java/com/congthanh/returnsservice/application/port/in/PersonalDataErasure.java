package com.congthanh.returnsservice.application.port.in;

public interface PersonalDataErasure {

    void erase(String requestId, String subjectId);
}
