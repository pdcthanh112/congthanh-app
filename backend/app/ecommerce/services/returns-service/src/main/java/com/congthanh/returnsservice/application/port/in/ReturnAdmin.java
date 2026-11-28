package com.congthanh.returnsservice.application.port.in;

import com.congthanh.returnsservice.domain.model.ItemCondition;
import com.congthanh.returnsservice.domain.model.ReturnRequest;
import com.congthanh.returnsservice.domain.model.ReturnStatus;

import java.util.List;
import java.util.Map;

public interface ReturnAdmin {

    ReturnRequest approve(String returnId, String by);

    ReturnRequest reject(String returnId, String by, String reason);

    ReturnRequest receive(String returnId, Map<String, ItemCondition> conditions, String by);

    ReturnRequest retryRefund(String returnId, String by);

    List<ReturnRequest> byStatus(ReturnStatus status, int limit);

    int resumeStuckRefunds();
}
