package com.congthanh.loyaltyservice.domain.model;

import java.time.Instant;

public record PointsActivity(Kind kind, String orderId, long points, String status, Instant at) {

    public enum Kind { EARNED, REDEEMED }
}
